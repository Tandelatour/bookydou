namespace Bookydou.Api.Dtos;

public sealed record CollectionLivreDto(
    int LivreId,
    string? Isbn,
    string Titre,
    string AuteurTexte,
    string? Description,
    string? Editeur,
    string? EditionNom,
    string? Tome,
    DateTime? DatePublication,
    string? ImageUrl,
    int? Note,
    IReadOnlyList<string> Genres,
    DateTime DateCreationLivre,
    DateTime DateAjoutCollection,
    DateTime? DateModificationLecture,
    bool Lu,
    bool PeutModifier);
