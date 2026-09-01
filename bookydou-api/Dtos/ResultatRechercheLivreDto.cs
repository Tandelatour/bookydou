namespace Bookydou.Api.Dtos;

public sealed record ResultatRechercheLivreDto(
    bool EstExistant,
    LivreDto? Livre,
    SuggestionLivreDto? Brouillon,
    IReadOnlyList<SuggestionLivreDto> Suggestions,
    string? Message);
