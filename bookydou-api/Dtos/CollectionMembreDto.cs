using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed record CollectionMembreDto(
    int UtilisateurId,
    string Login,
    string? Prenom,
    string? Nom,
    string Role,
    bool EstProprietaire)
{
    public static CollectionMembreDto DepuisEntite(CollectionMembre membre)
    {
        return new CollectionMembreDto(
            membre.UtilisateurId,
            membre.Utilisateur.Login,
            membre.Utilisateur.Prenom,
            membre.Utilisateur.Nom,
            membre.Role.ToString(),
            membre.Collection.UtilisateurId == membre.UtilisateurId);
    }
}
