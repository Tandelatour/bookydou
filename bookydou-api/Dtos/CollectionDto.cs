using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed record CollectionDto(
    int CollectionId,
    string Nom,
    string? Description,
    DateTime DateCreation,
    DateTime? DateModification,
    bool EstParDefaut,
    int NombreLivres,
    int NombreLivresLus)
{
    public static CollectionDto DepuisEntite(Collection collection)
    {
        var elementsActifs = collection.CollectionLivres.ToList();

        return new CollectionDto(
            collection.CollectionId,
            collection.Nom,
            collection.Description,
            collection.DateCreation,
            collection.DateModification,
            collection.Utilisateur?.CollectionParDefautId == collection.CollectionId,
            elementsActifs.Count,
            elementsActifs.Count(element => element.Lu));
    }
}
