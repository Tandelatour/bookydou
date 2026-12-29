using Bookydou.Api.Configuration;
using Bookydou.Api.Dtos;
using Bookydou.Api.Validations;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace Bookydou.Api.Services;

public sealed class ServiceRechercheLivresExterne
{
    private static readonly TimeSpan DelaiAttenteBnfFacultative = TimeSpan.FromSeconds(1);
    private static readonly TimeSpan DureeMemorisationResultats = TimeSpan.FromHours(12);
    private static readonly TimeSpan DureeMemorisationResultatsPartiels = TimeSpan.FromMinutes(2);
    private const int ScoreFournisseurBnfTexte = 100;

    private readonly ClientJsonExterne _client;
    private readonly ServiceRechercheLivresBnf _serviceRechercheLivresBnf;
    private readonly IMemoryCache _memoire;
    private readonly FournisseurLivresOptions _options;

    public ServiceRechercheLivresExterne(
        HttpClient httpClient,
        ServiceRechercheLivresBnf serviceRechercheLivresBnf,
        IMemoryCache memoire,
        IOptions<FournisseurLivresOptions> options)
    {
        _client = new ClientJsonExterne(httpClient);
        _serviceRechercheLivresBnf = serviceRechercheLivresBnf;
        _memoire = memoire;
        _options = options.Value;
    }

    public async Task<ResultatRechercheLivresExternes> RechercherSuggestionsAsync(
        string termeRecherche,
        bool estAutocompletion,
        IReadOnlyList<SuggestionAvecScore> suggestionsLocales,
        CancellationToken cancellationToken)
    {
        var terme = termeRecherche.Trim();
        var estRechercheParIsbn = ValidationIsbn.EstValide(ValidationIsbn.Normaliser(terme));
        var nombreMax = estAutocompletion
            ? Math.Clamp(_options.NombreResultatsAutocompletion, 4, 12)
            : Math.Clamp(_options.NombreResultatsMax, 10, 50);
        var fournisseurs = await RecupererSuggestionsFournisseursAsync(
            terme, estAutocompletion, estRechercheParIsbn, nombreMax, cancellationToken);
        var diagnostics = AssistantDiagnosticsRechercheLivres.ConstruireDiagnostics(
            fournisseurs.Resultats,
            GoogleBooksEstConfigure(),
            fournisseurs.DiagnosticsAdditionnels);

        var suggestionsClassees = AssistantClassementSuggestionsLivres.ClasserSuggestions(
            suggestionsLocales.Concat(fournisseurs.Suggestions),
            terme,
            nombreMax,
            _options.LanguePrioritaire,
            out var estConfiant);
        if (estAutocompletion)
        {
            suggestionsClassees.RemoveAll(suggestion => suggestion.EstSecondaire);
        }

        if (suggestionsClassees.Count > 0)
        {
            return new ResultatRechercheLivresExternes(suggestionsClassees, estConfiant, diagnostics);
        }

        if (fournisseurs.AuMoinsUneSourceARepondu)
        {
            return new ResultatRechercheLivresExternes([], false, diagnostics);
        }

        throw AssistantDiagnosticsRechercheLivres.ConstruireErreurPrioritaire(
            fournisseurs.Resultats.Select(resultat => resultat.CodeStatutHttp).FirstOrDefault(code => code.HasValue),
            fournisseurs.Resultats.Select(resultat => resultat.CodeStatutHttp).Skip(1).FirstOrDefault(code => code.HasValue),
            diagnostics);
    }

    // Éditions Google Books dont le titre contient le nom d'une série. Le booléen indique si Google Books a répondu.
    public async Task<(IReadOnlyList<SuggestionLivreDto> Livres, bool EstComplet)> RechercherTomesGoogleBooksAsync(
        string nomSerie,
        CancellationToken cancellationToken)
    {
        if (!GoogleBooksEstConfigure())
        {
            return ([], true);
        }

        var resultat = await RecupererSuggestionsGoogleBooksAsync(nomSerie, nomSerie, false, 40, cancellationToken);
        return (resultat.Suggestions.Select(suggestion => suggestion.Suggestion!).ToList(), resultat.EstInterrogeAvecSucces);
    }

    // Interroge Open Library, Google Books et, pour une recherche complète par mots, la BnF, en parallèle.
    // Les réponses sont mémorisées quelques heures pour ne pas redemander la même recherche aux services extérieurs.
    private async Task<ResultatFournisseurs> RecupererSuggestionsFournisseursAsync(
        string terme,
        bool estAutocompletion,
        bool estRechercheParIsbn,
        int nombreMax,
        CancellationToken cancellationToken)
    {
        var cleMemoire = $"recherche-livres:{(estAutocompletion ? "suggestion" : "complete")}:{OutilsRechercheTexteLivres.NormaliserTexte(terme)}";
        if (_memoire.TryGetValue(cleMemoire, out ResultatFournisseurs? resultatMemorise) && resultatMemorise is not null)
        {
            return resultatMemorise;
        }

        var variantes = AssistantClassementSuggestionsLivres
            .ConstruireVariantesRecherche(terme, estRechercheParIsbn, !estAutocompletion)
            .ToList();
        var tacheBnf = !estAutocompletion && !estRechercheParIsbn
            ? _serviceRechercheLivresBnf.RechercherParTexteAsync(terme, nombreMax, cancellationToken)
            : null;
        // Pour une édition française, la BnF donne l'éditeur et la date exacts : elle est interrogée d'office.
        var tacheBnfIsbn = estRechercheParIsbn && EstIsbnEditionFrancaise(terme)
            ? _serviceRechercheLivresBnf.RechercherParIsbnAsync(terme, cancellationToken)
            : null;
        var tachesOpenLibrary = Task.WhenAll(variantes.Select(variante =>
            RecupererSuggestionsOpenLibraryAsync(variante, terme, estRechercheParIsbn, nombreMax, cancellationToken)));
        var tachesGoogleBooks = GoogleBooksEstConfigure()
            ? Task.WhenAll(variantes.Select(variante =>
                RecupererSuggestionsGoogleBooksAsync(variante, terme, estRechercheParIsbn, nombreMax, cancellationToken)))
            : Task.FromResult(Array.Empty<ResultatRechercheExterne>());

        var resultats = (await tachesOpenLibrary).Concat(await tachesGoogleBooks).ToList();
        var suggestions = resultats.SelectMany(resultat => resultat.Suggestions).ToList();
        var diagnosticsAdditionnels = new List<DiagnosticRechercheLivres>();

        // La BnF est lente : quand un livre connu est déjà trouvé, elle ne fait plus attendre l'affichage.
        var livreConnuTrouve = AssistantNotorieteLivres.ContientLivreConnu(suggestions, terme);
        if (tacheBnf is not null && livreConnuTrouve)
        {
            await Task.WhenAny(tacheBnf, Task.Delay(DelaiAttenteBnfFacultative, cancellationToken));
        }

        if (tacheBnf is not null && (!livreConnuTrouve || tacheBnf.IsCompleted))
        {
            var resultatBnf = await tacheBnf;
            diagnosticsAdditionnels.Add(resultatBnf.Diagnostic);
            suggestions.AddRange(resultatBnf.Suggestions.Select(suggestion => new SuggestionAvecScore(suggestion, ScoreFournisseurBnfTexte)));
        }

        if (estRechercheParIsbn && (tacheBnfIsbn is not null || suggestions.Count == 0))
        {
            var resultatBnf = await (tacheBnfIsbn ?? _serviceRechercheLivresBnf.RechercherParIsbnAsync(terme, cancellationToken));
            diagnosticsAdditionnels.Add(resultatBnf.Diagnostic);
            if (resultatBnf.Suggestion is not null)
            {
                suggestions.Add(new SuggestionAvecScore(resultatBnf.Suggestion, 260));
            }
        }

        // Une recherche abandonnée par le navigateur est incomplète : elle ne doit pas être mémorisée.
        cancellationToken.ThrowIfCancellationRequested();

        var resultatFournisseurs = new ResultatFournisseurs(suggestions, resultats, diagnosticsAdditionnels);
        if (resultatFournisseurs.AuMoinsUneSourceARepondu)
        {
            // Si une source était en panne, on la réinterroge vite au lieu de garder un résultat partiel des heures.
            _memoire.Set(cleMemoire, resultatFournisseurs, resultatFournisseurs.ToutesLesSourcesOntRepondu
                ? DureeMemorisationResultats
                : DureeMemorisationResultatsPartiels);
        }

        return resultatFournisseurs;
    }

    private static bool EstIsbnEditionFrancaise(string terme)
    {
        var isbn = ValidationIsbn.Normaliser(terme);
        return isbn.StartsWith("9782", StringComparison.Ordinal)
            || isbn.StartsWith("97910", StringComparison.Ordinal)
            || (isbn.Length == 10 && isbn.StartsWith('2'));
    }

    private async Task<ResultatRechercheExterne> RecupererSuggestionsGoogleBooksAsync(
        string termeRequete, string termeRecherche, bool estRechercheParIsbn, int nombreMax, CancellationToken cancellationToken)
    {
        var urlGoogleBooks = ConstruireUrlRechercheGoogleBooks(termeRequete, estRechercheParIsbn, nombreMax);
        var corps = await _client.RecupererAsync<GoogleBooksResponse>(urlGoogleBooks, cancellationToken);

        if (corps.CodeStatutHttp.HasValue || corps.Corps?.Items is null)
        {
            return new ResultatRechercheExterne(
                "GoogleBooks",
                termeRequete,
                [],
                corps.CodeStatutHttp,
                corps.CodeStatutHttp is null,
                0);
        }

        var suggestions = corps.Corps.Items
            .Select(item => item.VolumeInfo)
            .Where(volume => volume is not null)
            .Where(volume => !estRechercheParIsbn
                || AssistantVolumeGoogleBooks.ContientIsbnExact(volume!.IndustryIdentifiers, termeRecherche))
            .Select(volume => new
            {
                Volume = volume!,
                Score = AssistantVolumeGoogleBooks.CalculerScore(volume!, termeRecherche, estRechercheParIsbn, _options.LanguePrioritaire),
            })
            .Where(resultat => resultat.Score > 0)
            .Select(resultat => new SuggestionAvecScore(
                AssistantVolumeGoogleBooks.MapperLivre(termeRecherche, estRechercheParIsbn, resultat.Volume),
                resultat.Score))
            .Where(resultat => resultat.Suggestion is not null)
            .Select(resultat => resultat with { Suggestion = resultat.Suggestion! })
            .Take(nombreMax)
            .ToList();

        return new ResultatRechercheExterne(
            "GoogleBooks",
            termeRequete,
            suggestions,
            null,
            true,
            corps.Corps.Items.Count);
    }

    private async Task<ResultatRechercheExterne> RecupererSuggestionsOpenLibraryAsync(
        string termeRequete, string termeRecherche, bool estRechercheParIsbn, int nombreMax, CancellationToken cancellationToken)
    {
        var tacheEditions = estRechercheParIsbn || termeRequete != termeRecherche
            ? Task.FromResult(new ResultatReponseJson<OpenLibrarySearchResponse>(null, null))
            : _client.RecupererAsync<OpenLibrarySearchResponse>(
                AssistantRequetesOpenLibrary.ConstruireUrlEditionsFrancaises(termeRequete, nombreMax), cancellationToken);
        var corps = await _client.RecupererAsync<OpenLibrarySearchResponse>(
            AssistantRequetesOpenLibrary.ConstruireUrlRecherche(termeRequete, estRechercheParIsbn, nombreMax), cancellationToken);
        var editions = (await tacheEditions).Corps?.Docs ?? [];
        var documents = editions
            .Select(AssistantRequetesOpenLibrary.ChoisirEditionFrancaise)
            .Concat(corps.Corps?.Docs ?? [])
            .DistinctBy(document => document.Cle ?? document.Title)
            .ToList();

        if (documents.Count == 0 && (corps.CodeStatutHttp.HasValue || corps.Corps?.Docs is null))
        {
            return new ResultatRechercheExterne(
                "OpenLibrary",
                termeRequete,
                [],
                corps.CodeStatutHttp,
                corps.CodeStatutHttp is null,
                0);
        }

        var suggestions = documents
            .Where(document => !estRechercheParIsbn
                || AssistantDocumentOpenLibrary.ContientIsbnExact(document, termeRecherche))
            .Select(document => new
            {
                Document = document,
                Score = AssistantDocumentOpenLibrary.CalculerScore(document, termeRecherche, estRechercheParIsbn),
            })
            .Where(resultat => resultat.Score > 0)
            .Select(resultat => new SuggestionAvecScore(
                AssistantDocumentOpenLibrary.MapperLivre(termeRecherche, estRechercheParIsbn, resultat.Document),
                resultat.Score,
                AssistantNotorieteLivres.Calculer(
                    resultat.Document.NombreEditions, resultat.Document.NombreLecteurs, resultat.Document.NombreNotes)))
            .Where(resultat => resultat.Suggestion is not null)
            .Select(resultat => resultat with { Suggestion = resultat.Suggestion! })
            .Take(nombreMax)
            .ToList();

        return new ResultatRechercheExterne(
            "OpenLibrary",
            termeRequete,
            suggestions,
            null,
            true,
            documents.Count);
    }

    private string ConstruireUrlRechercheGoogleBooks(string termeRecherche, bool estRechercheParIsbn, int nombreMax)
    {
        var baseUrl = _options.BaseUrl.TrimEnd('/');
        var q = estRechercheParIsbn ? $"isbn:{ValidationIsbn.Normaliser(termeRecherche)}" : termeRecherche;
        var parametres = new List<string>
        {
            $"q={Uri.EscapeDataString(q)}",
            $"maxResults={Math.Clamp(nombreMax, 10, 40)}",
            "printType=books",
            "orderBy=relevance",
        };

        if (!string.IsNullOrWhiteSpace(_options.LanguePrioritaire))
        {
            parametres.Add($"langRestrict={Uri.EscapeDataString(_options.LanguePrioritaire.Trim())}");
        }

        if (!string.IsNullOrWhiteSpace(_options.ApiKey))
        {
            parametres.Add($"key={Uri.EscapeDataString(_options.ApiKey)}");
        }

        return $"{baseUrl}/volumes?{string.Join("&", parametres)}";
    }

    private bool GoogleBooksEstConfigure()
    {
        return !string.IsNullOrWhiteSpace(_options.ApiKey)
            && !string.IsNullOrWhiteSpace(_options.BaseUrl);
    }


    private sealed record ResultatFournisseurs(
        IReadOnlyList<SuggestionAvecScore> Suggestions,
        IReadOnlyList<ResultatRechercheExterne> Resultats,
        IReadOnlyList<DiagnosticRechercheLivres> DiagnosticsAdditionnels)
    {
        public bool AuMoinsUneSourceARepondu =>
            Resultats.Any(resultat => resultat.EstInterrogeAvecSucces)
            || DiagnosticsAdditionnels.Any(diagnostic => diagnostic.EstInterrogeAvecSucces);

        public bool ToutesLesSourcesOntRepondu =>
            Resultats.All(resultat => resultat.EstInterrogeAvecSucces)
            && DiagnosticsAdditionnels.All(diagnostic => diagnostic.EstInterrogeAvecSucces);
    }
}
