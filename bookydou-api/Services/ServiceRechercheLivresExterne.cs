using System.Text.Json;
using Bookydou.Api.Configuration;
using Bookydou.Api.Dtos;
using Bookydou.Api.Validations;
using Microsoft.Extensions.Options;

namespace Bookydou.Api.Services;

public sealed class ServiceRechercheLivresExterne
{
    private static readonly TimeSpan DelaiMaxRequeteExterne = TimeSpan.FromSeconds(10);
    private static readonly JsonSerializerOptions OptionsJson = new()
    {
        PropertyNameCaseInsensitive = true,
    };

    private readonly HttpClient _httpClient;
    private readonly ServiceRechercheLivresBnf _serviceRechercheLivresBnf;
    private readonly FournisseurLivresOptions _options;

    public ServiceRechercheLivresExterne(
        HttpClient httpClient,
        ServiceRechercheLivresBnf serviceRechercheLivresBnf,
        IOptions<FournisseurLivresOptions> options)
    {
        _httpClient = httpClient;
        _serviceRechercheLivresBnf = serviceRechercheLivresBnf;
        _options = options.Value;
    }

    public async Task<ResultatRechercheLivresExternes> RechercherSuggestionsAsync(
        string termeRecherche,
        bool estAutocompletion,
        CancellationToken cancellationToken)
    {
        var terme = termeRecherche.Trim();
        var estRechercheParIsbn = ValidationIsbn.EstValide(ValidationIsbn.Normaliser(terme));
        var nombreMax = estAutocompletion
            ? Math.Clamp(_options.NombreResultatsAutocompletion, 4, 12)
            : Math.Clamp(_options.NombreResultatsMax, 10, 50);
        var variantes = AssistantClassementSuggestionsLivres
            .ConstruireVariantesRecherche(terme, estRechercheParIsbn, !estAutocompletion)
            .ToList();

        var resultatsOpenLibrary = await Task.WhenAll(variantes.Select(variante =>
            RecupererSuggestionsOpenLibraryAsync(variante, terme, estRechercheParIsbn, nombreMax, cancellationToken)));
        var suggestions = resultatsOpenLibrary.SelectMany(resultat => resultat.Suggestions).ToList();

        ResultatRechercheExterne[] resultatsGoogleBooks = [];
        if (!string.IsNullOrWhiteSpace(_options.ApiKey) && !string.IsNullOrWhiteSpace(_options.BaseUrl))
        {
            resultatsGoogleBooks = await Task.WhenAll(variantes.Select(variante =>
                RecupererSuggestionsGoogleBooksAsync(variante, terme, estRechercheParIsbn, nombreMax, cancellationToken)));
            suggestions.AddRange(resultatsGoogleBooks.SelectMany(resultat => resultat.Suggestions));
        }

        var diagnosticsAdditionnels = new List<DiagnosticRechercheLivres>();
        if (estRechercheParIsbn && suggestions.Count == 0)
        {
            var resultatBnf = await _serviceRechercheLivresBnf.RechercherParIsbnAsync(terme, cancellationToken);
            diagnosticsAdditionnels.Add(resultatBnf.Diagnostic);
            if (resultatBnf.Suggestion is not null)
            {
                suggestions.Add(new SuggestionAvecScore(resultatBnf.Suggestion, 220));
            }
        }

        var suggestionsClassees = AssistantClassementSuggestionsLivres.ClasserSuggestions(
            suggestions,
            terme,
            nombreMax,
            _options.LanguePrioritaire,
            out var estConfiant);
        if (suggestionsClassees.Count > 0)
        {
            return new ResultatRechercheLivresExternes(
                suggestionsClassees,
                estConfiant,
                ConstruireDiagnostics(
                    resultatsOpenLibrary.Concat(resultatsGoogleBooks),
                    GoogleBooksEstConfigure(),
                    diagnosticsAdditionnels));
        }

        var resultatsTousFournisseurs = resultatsOpenLibrary.Concat(resultatsGoogleBooks).ToList();
        if (resultatsTousFournisseurs.Any(resultat => resultat.EstInterrogeAvecSucces))
        {
            return new ResultatRechercheLivresExternes(
                [],
                false,
                ConstruireDiagnostics(resultatsTousFournisseurs, GoogleBooksEstConfigure(), diagnosticsAdditionnels));
        }

        throw ConstruireErreurPrioritaire(
            resultatsTousFournisseurs.Select(resultat => resultat.CodeStatutHttp).FirstOrDefault(code => code.HasValue),
            resultatsTousFournisseurs.Select(resultat => resultat.CodeStatutHttp).Skip(1).FirstOrDefault(code => code.HasValue),
            ConstruireDiagnostics(resultatsTousFournisseurs, GoogleBooksEstConfigure(), diagnosticsAdditionnels));
    }

    private async Task<ResultatRechercheExterne> RecupererSuggestionsGoogleBooksAsync(
        string termeRequete, string termeRecherche, bool estRechercheParIsbn, int nombreMax, CancellationToken cancellationToken)
    {
        var corps = await RecupererReponseJsonAsync<GoogleBooksResponse>(
            ConstruireUrlRechercheGoogleBooks(termeRequete, estRechercheParIsbn, nombreMax), cancellationToken);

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
        var corps = await RecupererReponseJsonAsync<OpenLibrarySearchResponse>(
            ConstruireUrlRechercheOpenLibrary(termeRequete, estRechercheParIsbn, nombreMax), cancellationToken);

        if (corps.CodeStatutHttp.HasValue || corps.Corps?.Docs is null)
        {
            return new ResultatRechercheExterne(
                "OpenLibrary",
                termeRequete,
                [],
                corps.CodeStatutHttp,
                corps.CodeStatutHttp is null,
                0);
        }

        var suggestions = corps.Corps.Docs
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
                resultat.Score))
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
            corps.Corps.Docs.Count);
    }

    private async Task<ResultatReponseJson<T>> RecupererReponseJsonAsync<T>(string url, CancellationToken cancellationToken)
    {
        using var delaiRequeteExterne = new CancellationTokenSource(DelaiMaxRequeteExterne);
        using var annulationRequete = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken, delaiRequeteExterne.Token);

        try
        {
            using var response = await _httpClient.GetAsync(url, HttpCompletionOption.ResponseHeadersRead, annulationRequete.Token);
            if (!response.IsSuccessStatusCode)
            {
                return new ResultatReponseJson<T>(default, (int)response.StatusCode);
            }

            await using var flux = await response.Content.ReadAsStreamAsync(annulationRequete.Token);
            var corps = await JsonSerializer.DeserializeAsync<T>(flux, OptionsJson, annulationRequete.Token);
            return new ResultatReponseJson<T>(corps, null);
        }
        catch (HttpRequestException)
        {
            return new ResultatReponseJson<T>(default, 503);
        }
        catch (OperationCanceledException) when (delaiRequeteExterne.IsCancellationRequested && !cancellationToken.IsCancellationRequested)
        {
            return new ResultatReponseJson<T>(default, 504);
        }
        catch (OperationCanceledException)
        {
            return new ResultatReponseJson<T>(default, 499);
        }
        catch (JsonException)
        {
            return new ResultatReponseJson<T>(default, 502);
        }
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

    private static string ConstruireUrlRechercheOpenLibrary(string termeRecherche, bool estRechercheParIsbn, int nombreMax)
    {
        var q = estRechercheParIsbn ? $"isbn:{ValidationIsbn.Normaliser(termeRecherche)}" : termeRecherche;
        var limite = Math.Clamp(nombreMax * 2, 10, 100);
        const string champsRecherche = "title,author_name,cover_i,first_publish_year,isbn,publisher,series_name,language";
        return $"https://openlibrary.org/search.json?q={Uri.EscapeDataString(q)}&limit={limite}&fields={Uri.EscapeDataString(champsRecherche)}";
    }

    private static ErreurRechercheLivresExterneException ConstruireErreurPrioritaire(
        int? codeOpenLibrary,
        int? codeGoogle,
        IReadOnlyList<DiagnosticRechercheLivres> diagnostics)
    {
        if (codeOpenLibrary.HasValue)
        {
            return new ErreurRechercheLivresExterneException(ConstruireMessageErreurOpenLibrary(codeOpenLibrary.Value), codeOpenLibrary.Value, diagnostics);
        }

        var codeGoogleBooks = codeGoogle ?? 503;
        return new ErreurRechercheLivresExterneException(ConstruireMessageErreurGoogleBooks(codeGoogleBooks), codeGoogleBooks, diagnostics);
    }

    private static IReadOnlyList<DiagnosticRechercheLivres> ConstruireDiagnostics(
        IEnumerable<ResultatRechercheExterne> resultats,
        bool googleBooksEstConfigure,
        IEnumerable<DiagnosticRechercheLivres> diagnosticsAdditionnels)
    {
        var diagnostics = resultats
            .Select(resultat => new DiagnosticRechercheLivres(
                resultat.Fournisseur,
                resultat.TermeRequete,
                resultat.CodeStatutHttp,
                resultat.EstInterrogeAvecSucces,
                resultat.NombreResultatsRecus,
                resultat.Suggestions.Count,
                null))
            .ToList();

        diagnostics.AddRange(diagnosticsAdditionnels);

        if (!googleBooksEstConfigure)
        {
            diagnostics.Add(new DiagnosticRechercheLivres(
                "GoogleBooks",
                null,
                null,
                false,
                0,
                0,
                "NonConfigure"));
        }

        return diagnostics;
    }

    private bool GoogleBooksEstConfigure()
    {
        return !string.IsNullOrWhiteSpace(_options.ApiKey)
            && !string.IsNullOrWhiteSpace(_options.BaseUrl);
    }

    private static string ConstruireMessageErreurOpenLibrary(int codeStatutHttp) => codeStatutHttp switch
    {
        429 => "Open Library limite temporairement les recherches. Réessayez dans quelques instants.",
        502 or 503 or 504 => "Open Library est temporairement indisponible. Réessayez dans quelques instants.",
        _ => "La recherche Open Library n'a pas pu aboutir pour le moment.",
    };

    private static string ConstruireMessageErreurGoogleBooks(int codeStatutHttp) => codeStatutHttp switch
    {
        401 or 403 => "La clé Google Books est refusée. Vérifiez sa configuration.",
        429 => "Google Books limite temporairement les recherches. Réessayez dans quelques instants.",
        502 or 503 or 504 => "Google Books est temporairement indisponible. Réessayez dans quelques instants.",
        _ => "La recherche Google Books n'a pas pu aboutir pour le moment.",
    };

    private sealed record ResultatRechercheExterne(
        string Fournisseur,
        string TermeRequete,
        IReadOnlyList<SuggestionAvecScore> Suggestions,
        int? CodeStatutHttp,
        bool EstInterrogeAvecSucces,
        int NombreResultatsRecus);
    private sealed record ResultatReponseJson<T>(T? Corps, int? CodeStatutHttp);
}

public sealed record ResultatRechercheLivresExternes(
    IReadOnlyList<SuggestionLivreDto> Suggestions,
    bool EstConfiant,
    IReadOnlyList<DiagnosticRechercheLivres> Diagnostics);

public sealed record DiagnosticRechercheLivres(
    string Fournisseur,
    string? TermeRequete,
    int? CodeStatutHttp,
    bool EstInterrogeAvecSucces,
    int NombreResultatsRecus,
    int NombreSuggestionsConservees,
    string? Motif);
