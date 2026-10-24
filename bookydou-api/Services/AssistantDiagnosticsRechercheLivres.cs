using Bookydou.Api.Dtos;

namespace Bookydou.Api.Services;

// Diagnostics journalisés et messages d'erreur des recherches de livres auprès des sources extérieures.
internal static class AssistantDiagnosticsRechercheLivres
{
    public static ErreurRechercheLivresExterneException ConstruireErreurPrioritaire(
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

    public static IReadOnlyList<DiagnosticRechercheLivres> ConstruireDiagnostics(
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

    public static string ConstruireMessageErreurOpenLibrary(int codeStatutHttp) => codeStatutHttp switch
    {
        429 => "Open Library limite temporairement les recherches. Réessayez dans quelques instants.",
        502 or 503 or 504 => "Open Library est temporairement indisponible. Réessayez dans quelques instants.",
        _ => "La recherche Open Library n'a pas pu aboutir pour le moment.",
    };

    public static string ConstruireMessageErreurGoogleBooks(int codeStatutHttp) => codeStatutHttp switch
    {
        401 or 403 => "La clé Google Books est refusée. Vérifiez sa configuration.",
        429 => "Google Books limite temporairement les recherches. Réessayez dans quelques instants.",
        502 or 503 or 504 => "Google Books est temporairement indisponible. Réessayez dans quelques instants.",
        _ => "La recherche Google Books n'a pas pu aboutir pour le moment.",
    };
}

internal sealed record ResultatRechercheExterne(
    string Fournisseur,
    string TermeRequete,
    IReadOnlyList<SuggestionAvecScore> Suggestions,
    int? CodeStatutHttp,
    bool EstInterrogeAvecSucces,
    int NombreResultatsRecus);
