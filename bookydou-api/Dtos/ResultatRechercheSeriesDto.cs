namespace Bookydou.Api.Dtos;

// TermeCorrige est renseigné quand la recherche a été faite avec un autre nom que celui saisi (« strompf » → « Les Schtroumpfs »).
// EstPartiel : un catalogue n'a pas répondu à temps, une nouvelle demande peut compléter la liste.
public sealed record ResultatRechercheSeriesDto(
    string? TermeCorrige,
    bool EstPartiel,
    IReadOnlyList<SerieLivresDto> Series);

public sealed record SerieLivresDto(
    string Nom,
    IReadOnlyList<TomeSerieDto> Tomes);

public sealed record TomeSerieDto(
    int Numero,
    string? Titre,
    int? LivreIdDansCollection,
    SuggestionLivreDto Livre);
