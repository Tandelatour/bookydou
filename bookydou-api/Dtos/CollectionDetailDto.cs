namespace Bookydou.Api.Dtos;

public sealed record CollectionDetailDto(
    int CollectionId,
    string Nom,
    string? Description,
    DateTime DateCreation,
    DateTime? DateModification,
    bool EstParDefaut,
    bool EstProprietaire,
    string ProprietaireLogin,
    string Role,
    IReadOnlyList<CollectionMembreDto> Membres,
    IReadOnlyList<CollectionLivreDto> Livres);
