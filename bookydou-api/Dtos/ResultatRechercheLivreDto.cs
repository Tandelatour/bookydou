namespace Bookydou.Api.Dtos;

public sealed record ResultatRechercheLivreDto(
    bool EstExistant,
    LivreDto? Livre,
    CreerLivreDto? Brouillon,
    IReadOnlyList<CreerLivreDto> Suggestions,
    string? Message);
