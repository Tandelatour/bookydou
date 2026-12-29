namespace Bookydou.Api.Dtos;

// TermeCorrige est renseigné quand la recherche a été faite avec un autre nom que celui saisi (« strompf » → « Les Schtroumpfs »).
public sealed record ResultatRechercheSeriesDto(
    string? TermeCorrige,
    IReadOnlyList<SerieLivresDto> Series);

public sealed record SerieLivresDto(
    string Nom,
    IReadOnlyList<TomeSerieDto> Tomes);

public sealed record TomeSerieDto(
    int Numero,
    string? Titre,
    int? LivreIdDansCollection,
    SuggestionLivreDto Livre);
