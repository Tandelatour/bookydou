using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed record CollectionDetailDto(
    int CollectionId,
    string Nom,
    string? Description,
    DateTime DateCreation,
    DateTime? DateModification,
    bool EstParDefaut,
    IReadOnlyList<CollectionLivreDto> Livres)
{
    public static CollectionDetailDto DepuisEntite(Collection collection)
    {
        return new CollectionDetailDto(
            collection.CollectionId,
            collection.Nom,
            collection.Description,
            collection.DateCreation,
            collection.DateModification,
            collection.Utilisateur?.CollectionParDefautId == collection.CollectionId,
            collection.CollectionLivres
                .OrderBy(element => element.Livre.Titre)
                .Select(CollectionLivreDto.DepuisEntite)
                .ToList());
    }
}
