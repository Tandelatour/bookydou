using System.Security.Claims;
using Bookydou.Api.Donnees;
using Bookydou.Api.Dtos;
using Bookydou.Api.Validations;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Bookydou.Api.Services;

// Recherche une série entière et indique, tome par tome, ce qui est déjà dans la collection choisie.
public sealed class ServiceRechercheSeries
{
    private static readonly TimeSpan DureeMemorisation = TimeSpan.FromDays(3);
    private static readonly TimeSpan DureeMemorisationEchec = TimeSpan.FromMinutes(10);
    private static readonly TimeSpan DelaiVerificationSaisie = TimeSpan.FromSeconds(2);
    private const int LongueurMinimumTitreTome = 6;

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
        var nom = AssistantTitreSerie.RetirerNumeroTome(terme);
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
            resultat.Series.Select(serie => new SerieLivresDto(
                serie.Nom,
                serie.Tomes.Select(tome => new TomeSerieDto(
                    tome.Numero,
                    tome.Titre,
                    livresPresents.FirstOrDefault(livre => EstMemeTome(livre, serie, tome))?.LivreId,
                    tome.Livre)).ToList())).ToList());
    }

    // Renvoie vrai quand la série est entièrement en mémoire.
    public async Task<bool> PreparerAsync(string nom, CancellationToken cancellationToken)
    {
        return (await TrouverSeriesAsync(nom, cancellationToken)).EstComplet;
    }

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
        return new ResultatSeries(
            AssistantRegroupementSeries.Regrouper(editions, nom),
            AssistantRegroupementSeries.DevinerNomSerie(editions, nom),
            estComplet);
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
            .Select(element => new { element.LivreId, element.Livre.Isbn, element.Livre.Titre, element.Livre.Tome })
            .ToListAsync(cancellationToken);
        return livres.Select(livre => ConstruireLivrePresent(livre.LivreId, livre.Isbn, livre.Titre, livre.Tome)).ToList();
    }

    private static LivrePresent ConstruireLivrePresent(int livreId, string? isbn, string titre, string? tome)
    {
        var analyse = AssistantTitreSerie.Analyser(titre);
        var debutTitre = titre.Split([" : ", " - ", " – "], 2, StringSplitOptions.None)[0];
        return new LivrePresent(
            livreId,
            ValidationIsbn.EstValide(isbn) ? ValidationIsbn.ConvertirEn13(isbn!) : null,
            AssistantTitreSerie.ConstruireCle(analyse?.Serie ?? debutTitre),
            analyse?.Numero ?? AssistantTitreSerie.LireNumero(tome),
            OutilsRechercheTexteLivres.NormaliserCompact(analyse is null ? titre : analyse.TitreTome));
    }

    // Une autre édition du même tome compte comme « déjà là » : même série et même numéro, ou même titre de tome.
    private static bool EstMemeTome(LivrePresent livre, SerieRegroupee serie, TomeRegroupe tome)
    {
        if (livre.Isbn is not null && tome.Isbns.Contains(livre.Isbn))
        {
            return true;
        }

        if (livre.Numero.HasValue)
        {
            return livre.Numero == tome.Numero
                && (livre.CleSerie == serie.Cle || EstTitreDuTome(livre, tome));
        }

        return EstTitreDuTome(livre, tome);
    }

    private static bool EstTitreDuTome(LivrePresent livre, TomeRegroupe tome)
    {
        return livre.TitreCompact.Length >= LongueurMinimumTitreTome && tome.TitresCompacts.Contains(livre.TitreCompact);
    }

    private sealed record LivrePresent(int LivreId, string? Isbn, string CleSerie, int? Numero, string TitreCompact);
}
