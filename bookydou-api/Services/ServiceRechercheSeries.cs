using System.Security.Claims;
using Bookydou.Api.Donnees;
using Bookydou.Api.Dtos;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Bookydou.Api.Services;

// Recherche une série entière et indique, tome par tome, ce qui est déjà dans la collection choisie.
public sealed class ServiceRechercheSeries
{
    private static readonly TimeSpan DureeMemorisation = TimeSpan.FromDays(3);
    private static readonly TimeSpan DureeMemorisationEchec = TimeSpan.FromMinutes(10);
    private static readonly TimeSpan DureeMemorisationPartielle = TimeSpan.FromHours(6);
    private static readonly TimeSpan DelaiVerificationSaisie = TimeSpan.FromSeconds(2);

    private readonly BookydouDbContext _contexte;
    private readonly IMemoryCache _memoire;
    private readonly ServiceMemoireSeries _memoireSeries;
    private readonly ServiceAutorisationCollections _serviceAutorisationCollections;
    private readonly ServiceRechercheSeriesBnf _serviceRechercheSeriesBnf;
    private readonly ServiceRechercheLivresExterne _serviceRechercheLivresExterne;
    private readonly ServiceRechercheSeriesOpenLibrary _serviceRechercheSeriesOpenLibrary;

    public ServiceRechercheSeries(
        BookydouDbContext contexte,
        IMemoryCache memoire,
        ServiceMemoireSeries memoireSeries,
        ServiceAutorisationCollections serviceAutorisationCollections,
        ServiceRechercheSeriesBnf serviceRechercheSeriesBnf,
        ServiceRechercheLivresExterne serviceRechercheLivresExterne,
        ServiceRechercheSeriesOpenLibrary serviceRechercheSeriesOpenLibrary)
    {
        _contexte = contexte;
        _memoire = memoire;
        _memoireSeries = memoireSeries;
        _serviceAutorisationCollections = serviceAutorisationCollections;
        _serviceRechercheSeriesBnf = serviceRechercheSeriesBnf;
        _serviceRechercheLivresExterne = serviceRechercheLivresExterne;
        _serviceRechercheSeriesOpenLibrary = serviceRechercheSeriesOpenLibrary;
    }

    public async Task<ResultatRechercheSeriesDto> RechercherAsync(
        string terme,
        int? collectionId,
        ClaimsPrincipal utilisateur,
        CancellationToken cancellationToken)
    {
        var nom = AssistantTitreSerie.RemplacerParNomCatalogue(AssistantTitreSerie.RetirerNumeroTome(terme));
        var nomCorrige = AssistantNomsSeries.Corriger(nom);

        // Les deux orthographes sont cherchées en même temps ; celle saisie l'emporte si une série porte exactement ce nom.
        var tacheSaisie = TrouverSeriesAsync(nom, cancellationToken);
        var tacheCorrigee = nomCorrige is null ? null : TrouverSeriesAsync(nomCorrige, cancellationToken);
        var resultatCorrige = tacheCorrigee is null ? null : await tacheCorrigee;
        if (resultatCorrige is { EstComplet: true, Series.Count: > 0 })
        {
            // La série corrigée est connue : elle s'affiche sans attendre, et l'orthographe saisie se vérifie à la demande suivante.
            await Task.WhenAny(tacheSaisie, Task.Delay(DelaiVerificationSaisie, cancellationToken));
        }

        var resultat = resultatCorrige is not { EstComplet: true, Series.Count: > 0 } || tacheSaisie.IsCompleted
            ? await tacheSaisie
            : new ResultatSeries([], null, false);
        var cleSaisie = AssistantTitreSerie.ConstruireCle(nom);
        var porteCeNom = resultat.Series.Any(serie => serie.Cle == cleSaisie);
        var utiliseCorrection = !porteCeNom && resultatCorrige?.Series.Count > 0;
        if (utiliseCorrection)
        {
            resultat = resultatCorrige! with { EstComplet = resultatCorrige.EstComplet && resultat.EstComplet };
        }
        else if (resultat.NomDevine is not null)
        {
            // « Léonard le génie » mêle le nom de la série et le titre d'un tome : la série « Léonard » est cherchée en entier.
            var resultatDevine = await TrouverSeriesAsync(resultat.NomDevine, cancellationToken);
            resultat = resultatDevine.Series.Count > 0 ? resultatDevine : resultat;
        }

        var livresPresents = resultat.Series.Count == 0 || collectionId is null
            ? []
            : await ChargerLivresPresentsAsync(collectionId.Value, utilisateur, cancellationToken);
        return new ResultatRechercheSeriesDto(
            utiliseCorrection ? nomCorrige : null,
            !resultat.EstComplet,
            resultat.Series.Select(serie => ConstruireSerie(serie, livresPresents)).ToList());
    }

    private static SerieLivresDto ConstruireSerie(SerieRegroupee serie, IReadOnlyList<LivrePresent> livresPresents)
    {
        var comparateur = new ComparateurTomes(serie);
        var livreIds = new Dictionary<int, int>();
        foreach (var livre in livresPresents)
        {
            if (comparateur.Trouver(livre) is { } tome)
            {
                livreIds.TryAdd(tome.Numero, livre.LivreId);
            }
        }

        return new SerieLivresDto(
            serie.Nom,
            serie.Tomes.Select(tome => new TomeSerieDto(
                tome.Numero,
                tome.Titre,
                livreIds.TryGetValue(tome.Numero, out var livreId) ? livreId : null,
                tome.Livre)).ToList());
    }

    // Renvoie vrai quand la série est entièrement en mémoire.
    public async Task<bool> PreparerAsync(string nom, CancellationToken cancellationToken)
    {
        return (await TrouverSeriesAsync(AssistantTitreSerie.RemplacerParNomCatalogue(nom), cancellationToken)).EstComplet;
    }

    internal static string ConstruireCleMemoirePartielle(string cle) => $"recherche-series-partielle:{cle}";

    private async Task<ResultatSeries> TrouverSeriesAsync(string nom, CancellationToken cancellationToken)
    {
        var cle = AssistantTitreSerie.ConstruireCle(nom);
        var cleMemoire = $"recherche-series:{cle}";
        if (_memoire.TryGetValue(cleMemoire, out ResultatSeries? resultatMemorise) && resultatMemorise is not null)
        {
            return resultatMemorise;
        }

        var serieRetrouvee = await _memoireSeries.LireAsync(cle, cancellationToken);
        if (serieRetrouvee is { EstAncienne: false })
        {
            return _memoire.Set(cleMemoire, serieRetrouvee.Resultat, DureeMemorisation);
        }

        var resultat = await InterrogerCataloguesAsync(nom, cancellationToken);
        if (!resultat.EstComplet)
        {
            if (resultat.Series.Count > 0)
            {
                // L'affichage par saga s'en contente en attendant la liste complète.
                _memoire.Set(ConstruireCleMemoirePartielle(cle), resultat, DureeMemorisationPartielle);
            }

            // Une ancienne liste complète vaut mieux qu'une liste trouée.
            return serieRetrouvee?.Resultat ?? resultat;
        }

        await _memoireSeries.EnregistrerAsync(cle, resultat, cancellationToken);
        return _memoire.Set(cleMemoire, resultat, DureeMemorisation);
    }

    private async Task<ResultatSeries> InterrogerCataloguesAsync(string nom, CancellationToken cancellationToken)
    {
        var cleMemoire = OutilsRechercheTexteLivres.NormaliserTexte(nom);
        var tacheGoogleBooks = RechercherGoogleBooksAsync(nom, cancellationToken);
        var tacheOpenLibrary = MemoriserSiCompletAsync(
            $"series-openlibrary:{cleMemoire}",
            () => _serviceRechercheSeriesOpenLibrary.RechercherTomesAsync(nom, cancellationToken));
        var apercuBnf = await _serviceRechercheSeriesBnf.RechercherApercuAsync(nom, cancellationToken);

        // Les auteurs reconnus dans l'aperçu permettent de chercher tous les tomes sans attendre les autres sources.
        var auteurs = AssistantRegroupementSeries.TrouverAuteurs(apercuBnf.Editions, nom);
        if (auteurs.Length == 0)
        {
            auteurs = AssistantRegroupementSeries.TrouverAuteurs((await tacheOpenLibrary).Editions, nom);
        }

        // Rien n'évoque une série de ce nom (« strompf ») : inutile de demander d'autres pages à la BnF, qui est lente.
        var tacheTomesBnf = auteurs.Length == 0 && !AssistantRegroupementSeries.EvoqueUneSerie(apercuBnf.Editions, nom)
            ? Task.FromResult(new ResultatTomes([], true))
            : _serviceRechercheSeriesBnf.RechercherTomesAsync(nom, auteurs, cancellationToken);
        var tacheComplement = auteurs.Length == 0
            ? Task.FromResult(new ResultatTomes([], true))
            : MemoriserSiCompletAsync(
                $"series-openlibrary:{string.Join(' ', auteurs)}:{cleMemoire}",
                () => _serviceRechercheSeriesOpenLibrary.RechercherParAuteursAsync(nom, auteurs, cancellationToken));
        var resultats = await Task.WhenAll(tacheOpenLibrary, tacheTomesBnf, tacheComplement);
        var googleBooks = await tacheGoogleBooks;
        cancellationToken.ThrowIfCancellationRequested();

        var editions = resultats.Prepend(apercuBnf)
            .SelectMany(resultat => resultat.Editions)
            .Concat(googleBooks)
            .ToList();
        var estComplet = apercuBnf.EstComplet && resultats.All(resultat => resultat.EstComplet);
        var ordreVerifie = resultats[0].EstComplet && resultats[2].EstComplet;
        var series = AssistantRegroupementSeries.Regrouper(RetirerDoublons(editions), nom, ordreVerifie);
        var numerosAbsents = AssistantTomesAbsents.ListerNumeros(series, nom);
        if (numerosAbsents.Length > 0)
        {
            var absents = await _serviceRechercheSeriesBnf.RechercherNumerosAsync(nom, numerosAbsents, cancellationToken);
            editions.AddRange(AssistantTomesAbsents.Rattacher(absents.Editions, nom, numerosAbsents));
            estComplet &= absents.EstComplet;
            series = AssistantRegroupementSeries.Regrouper(RetirerDoublons(editions), nom, ordreVerifie);
        }

        return new ResultatSeries(
            series,
            AssistantRegroupementSeries.DevinerNomSerie(editions, nom),
            estComplet);
    }

    // La même notice revient d'une demande à l'autre : elle ne doit compter qu'une fois.
    private static List<EditionCatalogue> RetirerDoublons(List<EditionCatalogue> editions)
    {
        return editions.DistinctBy(edition => (
            edition.Livre.Isbn,
            edition.Livre.Titre,
            edition.Livre.Editeur,
            edition.Livre.DatePublication,
            edition.Position,
            edition.Notice)).ToList();
    }

    // Une recherche partielle est relancée peu après : ce qui a déjà répondu n'est pas redemandé.
    private async Task<ResultatTomes> MemoriserSiCompletAsync(string cleMemoire, Func<Task<ResultatTomes>> rechercher)
    {
        if (_memoire.TryGetValue(cleMemoire, out ResultatTomes? resultatMemorise) && resultatMemorise is not null)
        {
            return resultatMemorise;
        }

        var resultat = await rechercher();
        return resultat.EstComplet ? _memoire.Set(cleMemoire, resultat, DureeMemorisation) : resultat;
    }

    // Google Books ne fait que compléter : son quota gratuit est vite épuisé, et son absence ne rend pas la liste partielle.
    private async Task<IReadOnlyList<EditionCatalogue>> RechercherGoogleBooksAsync(string nom, CancellationToken cancellationToken)
    {
        var cleMemoire = $"series-googlebooks:{OutilsRechercheTexteLivres.NormaliserTexte(nom)}";
        if (_memoire.TryGetValue(cleMemoire, out IReadOnlyList<EditionCatalogue>? editionsMemorisees) && editionsMemorisees is not null)
        {
            return editionsMemorisees;
        }

        var (livres, aRepondu) = await _serviceRechercheLivresExterne.RechercherTomesGoogleBooksAsync(nom, cancellationToken);
        cancellationToken.ThrowIfCancellationRequested();
        IReadOnlyList<EditionCatalogue> editions = livres.Select(livre => new EditionCatalogue(livre)).ToList();
        return _memoire.Set(cleMemoire, editions, aRepondu ? DureeMemorisation : DureeMemorisationEchec);
    }

    private async Task<IReadOnlyList<LivrePresent>> ChargerLivresPresentsAsync(
        int collectionId,
        ClaimsPrincipal utilisateur,
        CancellationToken cancellationToken)
    {
        // Sans accès à la collection, rien n'est révélé de son contenu.
        if (await _serviceAutorisationCollections.ObtenirRoleAsync(collectionId, utilisateur, cancellationToken) is null)
        {
            return [];
        }

        var livres = await _contexte.CollectionLivres
            .AsNoTracking()
            .Where(element => element.CollectionId == collectionId)
            .Select(element => new { element.LivreId, element.Livre.Isbn, element.Livre.Titre, element.Livre.Tome, element.Livre.AuteurTexte })
            .ToListAsync(cancellationToken);
        return livres.Select(livre => LivrePresent.Construire(livre.LivreId, livre.Isbn, livre.Titre, livre.Tome, livre.AuteurTexte)).ToList();
    }
}
