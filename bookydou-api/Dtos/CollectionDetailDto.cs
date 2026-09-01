using Bookydou.Api.Entites;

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
    IReadOnlyList<CollectionLivreDto> Livres)
{
    public static CollectionDetailDto DepuisEntite(Collection collection, int utilisateurId, int? collectionParDefautId = null)
    {
        return new CollectionDetailDto(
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
            collection.Membres.Select(CollectionMembreDto.DepuisEntite).ToList(),
            collection.CollectionLivres
                .OrderBy(element => element.Livre.Titre)
                .Select(element => CollectionLivreDto.DepuisEntite(element, utilisateurId))
                .ToList());
    }
}
