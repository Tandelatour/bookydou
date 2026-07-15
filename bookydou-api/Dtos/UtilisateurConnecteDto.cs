using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed record UtilisateurConnecteDto(
    int UtilisateurId,
    string Email,
    string Login)
{
    public static UtilisateurConnecteDto DepuisEntite(Utilisateur utilisateur)
    {
        return new UtilisateurConnecteDto(
            utilisateur.UtilisateurId,
            utilisateur.Email,
            utilisateur.Login);
    }
}
