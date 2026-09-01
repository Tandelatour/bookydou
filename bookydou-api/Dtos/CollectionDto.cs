using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed record CollectionDto(
    int CollectionId,
    string Nom,
    string? Description,
    DateTime DateCreation,
    DateTime? DateModification,
    bool EstParDefaut,
    bool EstProprietaire,
    string ProprietaireLogin,
    string Role,
    int NombreLivres,
    int NombreLivresLus)
{
    public static CollectionDto DepuisEntite(Collection collection, int utilisateurId, int? collectionParDefautId = null)
    {
        var elementsActifs = collection.CollectionLivres.ToList();

        return new CollectionDto(
            collection.CollectionId,
            collection.Nom,
            collection.Description,
            collection.DateCreation,
            collection.DateModification,
            (collectionParDefautId ?? collection.Utilisateur?.CollectionParDefautId) == collection.CollectionId,
            collection.UtilisateurId == utilisateurId,
            collection.Utilisateur?.Login ?? string.Empty,
            collection.UtilisateurId == utilisateurId
                ? nameof(RoleMembreCollection.Gestion)
                : collection.Membres.FirstOrDefault(membre => membre.UtilisateurId == utilisateurId)?.Role.ToString() ?? nameof(RoleMembreCollection.Lecture),
            elementsActifs.Count,
            elementsActifs.Count(element => element.Lectures.Any(lecture => lecture.UtilisateurId == utilisateurId && lecture.Lu)));
    }
}
