using Bookydou.Api.Dtos;

namespace Bookydou.Api.Services;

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
