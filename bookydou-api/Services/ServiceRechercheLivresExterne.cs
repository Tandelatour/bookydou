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
    private readonly FournisseurLivresOptions _options;

    public ServiceRechercheLivresExterne(
        HttpClient httpClient,
        IOptions<FournisseurLivresOptions> options)
    {
        _httpClient = httpClient;
        _options = options.Value;
    }

    public async Task<IReadOnlyList<CreerLivreDto>> RechercherSuggestionsAsync(
        string termeRecherche,
        CancellationToken cancellationToken)
    {
        var terme = termeRecherche.Trim();
        var estRechercheParIsbn = ValidationIsbn.EstValide(ValidationIsbn.Normaliser(terme));
        var nombreMax = Math.Clamp(_options.NombreResultatsMax, 4, 8);

        var resultatOpenLibrary = await RecupererSuggestionsOpenLibraryAsync(
            terme,
            estRechercheParIsbn,
            nombreMax,
            cancellationToken);

        var suggestionsFusionnees = new List<CreerLivreDto>(resultatOpenLibrary.Suggestions);
        var suggestionsDedupliquees = DedupliquerSuggestions(suggestionsFusionnees, nombreMax);

        if (suggestionsDedupliquees.Count > 0)
        {
            return suggestionsDedupliquees;
        }

        ResultatRechercheExterne? resultatGoogle = null;

        if (DoitInterrogerGoogleBooks(suggestionsDedupliquees.Count, nombreMax))
        {
            resultatGoogle = await RecupererSuggestionsGoogleBooksAsync(
                terme,
                estRechercheParIsbn,
                nombreMax,
                cancellationToken);

            suggestionsFusionnees.AddRange(resultatGoogle.Suggestions);
            suggestionsDedupliquees = DedupliquerSuggestions(suggestionsFusionnees, nombreMax);
        }

        if (suggestionsDedupliquees.Count > 0)
        {
            return suggestionsDedupliquees;
        }

        if (resultatOpenLibrary.EstInterrogeAvecSucces || resultatGoogle?.EstInterrogeAvecSucces == true)
        {
            return [];
        }

        throw ConstruireErreurPrioritaire(
            resultatOpenLibrary.CodeStatutHttp,
            resultatGoogle?.CodeStatutHttp);
    }

    private async Task<ResultatRechercheExterne> RecupererSuggestionsGoogleBooksAsync(
        string termeRecherche,
        bool estRechercheParIsbn,
        int nombreMax,
        CancellationToken cancellationToken)
    {
        var corps = await RecupererReponseJsonAsync<GoogleBooksResponse>(
            ConstruireUrlRechercheGoogleBooks(termeRecherche, estRechercheParIsbn, nombreMax),
            cancellationToken);

        if (corps.CodeStatutHttp.HasValue || corps.Corps?.Items is null)
        {
            return new ResultatRechercheExterne([], corps.CodeStatutHttp, corps.CodeStatutHttp is null);
        }

        var suggestions = corps.Corps.Items
            .Select(item => item.VolumeInfo)
            .Where(volume => volume is not null)
            .Select(volume => new
            {
                Volume = volume!,
                Score = AssistantVolumeGoogleBooks.CalculerScore(
                    volume!,
                    termeRecherche,
                    estRechercheParIsbn,
                    _options.LanguePrioritaire),
            })
            .Where(resultat => resultat.Score > 0)
            .OrderByDescending(resultat => resultat.Score)
            .Select(resultat => AssistantVolumeGoogleBooks.MapperLivre(
                termeRecherche,
                estRechercheParIsbn,
                resultat.Volume))
            .Where(EstSuggestionValide)
            .Select(suggestion => suggestion!)
            .Take(nombreMax)
            .ToList();

        return new ResultatRechercheExterne(suggestions, null, true);
    }

    private async Task<ResultatRechercheExterne> RecupererSuggestionsOpenLibraryAsync(
        string termeRecherche,
        bool estRechercheParIsbn,
        int nombreMax,
        CancellationToken cancellationToken)
    {
        var corps = await RecupererReponseJsonAsync<OpenLibrarySearchResponse>(
            ConstruireUrlRechercheOpenLibrary(termeRecherche, estRechercheParIsbn, nombreMax),
            cancellationToken);

        if (corps.CodeStatutHttp.HasValue || corps.Corps?.Docs is null)
        {
            return new ResultatRechercheExterne([], corps.CodeStatutHttp, corps.CodeStatutHttp is null);
        }

        var suggestions = corps.Corps.Docs
            .Select(document => new
            {
                Document = document,
                Score = AssistantDocumentOpenLibrary.CalculerScore(
                    document,
                    termeRecherche,
                    estRechercheParIsbn),
            })
            .Where(resultat => resultat.Score > 0)
            .OrderByDescending(resultat => resultat.Score)
            .Select(resultat => AssistantDocumentOpenLibrary.MapperLivre(
                termeRecherche,
                estRechercheParIsbn,
                resultat.Document))
            .Where(EstSuggestionValide)
            .Select(suggestion => suggestion!)
            .Take(nombreMax)
            .ToList();

        return new ResultatRechercheExterne(suggestions, null, true);
    }

    private async Task<ResultatReponseJson<T>> RecupererReponseJsonAsync<T>(
        string url,
        CancellationToken cancellationToken)
    {
        using var delaiRequeteExterne = new CancellationTokenSource(DelaiMaxRequeteExterne);
        using var annulationRequete = CancellationTokenSource.CreateLinkedTokenSource(
            cancellationToken,
            delaiRequeteExterne.Token);

        try
        {
            using var response = await _httpClient
                .GetAsync(url, HttpCompletionOption.ResponseHeadersRead, annulationRequete.Token);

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
        catch (OperationCanceledException) when (delaiRequeteExterne.IsCancellationRequested
            && !cancellationToken.IsCancellationRequested)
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

    private string ConstruireUrlRechercheGoogleBooks(
        string termeRecherche,
        bool estRechercheParIsbn,
        int nombreMax)
    {
        var baseUrl = _options.BaseUrl.TrimEnd('/');
        var q = estRechercheParIsbn
            ? $"isbn:{ValidationIsbn.Normaliser(termeRecherche)}"
            : termeRecherche;

        var parametres = new List<string>
        {
            $"q={Uri.EscapeDataString(q)}",
            $"maxResults={Math.Clamp(nombreMax + 2, 6, 10)}",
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

    private static string ConstruireUrlRechercheOpenLibrary(
        string termeRecherche,
        bool estRechercheParIsbn,
        int nombreMax)
    {
        var q = estRechercheParIsbn
            ? $"isbn:{ValidationIsbn.Normaliser(termeRecherche)}"
            : termeRecherche;

        var limite = Math.Clamp(nombreMax * 2, 10, 18);
        return $"https://openlibrary.org/search.json?q={Uri.EscapeDataString(q)}&limit={limite}";
    }

    private bool DoitInterrogerGoogleBooks(int nombreSuggestionsActuelles, int nombreMax)
    {
        return nombreSuggestionsActuelles < nombreMax
            && !string.IsNullOrWhiteSpace(_options.ApiKey)
            && !string.IsNullOrWhiteSpace(_options.BaseUrl);
    }

    private static List<CreerLivreDto> DedupliquerSuggestions(
        IEnumerable<CreerLivreDto> suggestions,
        int nombreMax)
    {
        return suggestions
            .Where(EstSuggestionValide)
            .Select(suggestion => suggestion!)
            .GroupBy(ConstruireCleSuggestion)
            .Select(groupe => groupe.First())
            .Take(nombreMax)
            .ToList();
    }

    private static bool EstSuggestionValide(CreerLivreDto? suggestion)
    {
        return suggestion is not null
            && !string.IsNullOrWhiteSpace(suggestion.Isbn)
            && !string.IsNullOrWhiteSpace(suggestion.Titre)
            && !string.IsNullOrWhiteSpace(suggestion.AuteurTexte);
    }

    private static string ConstruireCleSuggestion(CreerLivreDto suggestion)
    {
        return string.Join(
            "|",
            suggestion.Isbn.Trim().ToUpperInvariant(),
            suggestion.Titre.Trim().ToUpperInvariant(),
            suggestion.AuteurTexte.Trim().ToUpperInvariant());
    }

    private static ErreurRechercheLivresExterneException ConstruireErreurPrioritaire(
        int? codeOpenLibrary,
        int? codeGoogle)
    {
        if (codeOpenLibrary.HasValue)
        {
            return new ErreurRechercheLivresExterneException(
                ConstruireMessageErreurOpenLibrary(codeOpenLibrary.Value),
                codeOpenLibrary.Value);
        }

        var codeGoogleBooks = codeGoogle ?? 503;

        return new ErreurRechercheLivresExterneException(
            ConstruireMessageErreurGoogleBooks(codeGoogleBooks),
            codeGoogleBooks);
    }

    private static string ConstruireMessageErreurOpenLibrary(int codeStatutHttp)
    {
        return codeStatutHttp switch
        {
            429 => "Open Library limite temporairement les recherches. Réessayez dans quelques instants.",
            502 or 503 or 504 => "Open Library est temporairement indisponible. Réessayez dans quelques instants.",
            _ => "La recherche Open Library n'a pas pu aboutir pour le moment.",
        };
    }

    private static string ConstruireMessageErreurGoogleBooks(int codeStatutHttp)
    {
        return codeStatutHttp switch
        {
            401 or 403 => "La clé Google Books est refusée. Vérifiez sa configuration.",
            429 => "Google Books limite temporairement les recherches. Réessayez dans quelques instants.",
            502 or 503 or 504 => "Google Books est temporairement indisponible. Réessayez dans quelques instants.",
            _ => "La recherche Google Books n'a pas pu aboutir pour le moment.",
        };
    }

    private sealed record ResultatRechercheExterne(
        IReadOnlyList<CreerLivreDto> Suggestions,
        int? CodeStatutHttp,
        bool EstInterrogeAvecSucces);

    private sealed record ResultatReponseJson<T>(
        T? Corps,
        int? CodeStatutHttp);
}
