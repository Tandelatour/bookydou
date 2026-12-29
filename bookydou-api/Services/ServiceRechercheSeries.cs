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
    private static readonly TimeSpan DureeMemorisation = TimeSpan.FromHours(12);
    private static readonly TimeSpan DureeMemorisationPartielle = TimeSpan.FromMinutes(2);
    private const int LongueurMinimumTitreTome = 6;

    private readonly BookydouDbContext _contexte;
    private readonly IMemoryCache _memoire;
    private readonly ServiceAutorisationCollections _serviceAutorisationCollections;
    private readonly ServiceRechercheLivresBnf _serviceRechercheLivresBnf;
    private readonly ServiceRechercheLivresExterne _serviceRechercheLivresExterne;
    private readonly ServiceRechercheSeriesOpenLibrary _serviceRechercheSeriesOpenLibrary;

    public ServiceRechercheSeries(
        BookydouDbContext contexte,
        IMemoryCache memoire,
        ServiceAutorisationCollections serviceAutorisationCollections,
        ServiceRechercheLivresBnf serviceRechercheLivresBnf,
        ServiceRechercheLivresExterne serviceRechercheLivresExterne,
        ServiceRechercheSeriesOpenLibrary serviceRechercheSeriesOpenLibrary)
    {
        _contexte = contexte;
        _memoire = memoire;
        _serviceAutorisationCollections = serviceAutorisationCollections;
        _serviceRechercheLivresBnf = serviceRechercheLivresBnf;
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
        var series = await tacheSaisie;
        var seriesCorrigees = tacheCorrigee is null ? [] : await tacheCorrigee;
        var cleSaisie = AssistantTitreSerie.ConstruireCle(nom);
        var utiliseCorrection = seriesCorrigees.Count > 0 && series.All(serie => serie.Cle != cleSaisie);
        if (utiliseCorrection)
        {
            series = seriesCorrigees;
        }

        var livresPresents = series.Count == 0 || collectionId is null
            ? []
            : await ChargerLivresPresentsAsync(collectionId.Value, utilisateur, cancellationToken);
        return new ResultatRechercheSeriesDto(
            utiliseCorrection ? nomCorrige : null,
            series.Select(serie => new SerieLivresDto(
                serie.Nom,
                serie.Tomes.Select(tome => new TomeSerieDto(
                    tome.Numero,
                    tome.Titre,
                    livresPresents.FirstOrDefault(livre => EstMemeTome(livre, serie, tome))?.LivreId,
                    tome.Livre)).ToList())).ToList());
    }

    private async Task<IReadOnlyList<SerieRegroupee>> TrouverSeriesAsync(string nom, CancellationToken cancellationToken)
    {
        var cleMemoire = $"recherche-series:{OutilsRechercheTexteLivres.NormaliserTexte(nom)}";
        if (_memoire.TryGetValue(cleMemoire, out IReadOnlyList<SerieRegroupee>? seriesMemorisees) && seriesMemorisees is not null)
        {
            return seriesMemorisees;
        }

        var tacheBnf = _serviceRechercheLivresBnf.RechercherTomesAsync(nom, cancellationToken);
        var tacheGoogleBooks = _serviceRechercheLivresExterne.RechercherTomesGoogleBooksAsync(nom, cancellationToken);
        var tacheOpenLibrary = _serviceRechercheSeriesOpenLibrary.RechercherTomesAsync(nom, cancellationToken);
        var resultatBnf = await tacheBnf;
        var resultatOpenLibrary = await tacheOpenLibrary;
        var resultatGoogleBooks = await tacheGoogleBooks;
        cancellationToken.ThrowIfCancellationRequested();

        var editions = resultatOpenLibrary.Editions
            .Concat(resultatBnf.Suggestions.Concat(resultatGoogleBooks.Livres).Select(livre => new EditionCatalogue(livre)));
        var series = AssistantRegroupementSeries.Regrouper(editions, nom);
        var estComplet = resultatBnf.Diagnostic.EstInterrogeAvecSucces && resultatOpenLibrary.EstComplet && resultatGoogleBooks.EstComplet;
        _memoire.Set(cleMemoire, series, estComplet ? DureeMemorisation : DureeMemorisationPartielle);
        return series;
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
            isbn is null ? null : ValidationIsbn.Normaliser(isbn),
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
