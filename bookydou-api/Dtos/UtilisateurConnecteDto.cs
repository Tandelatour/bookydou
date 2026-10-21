using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed record UtilisateurConnecteDto(
    int UtilisateurId,
    string Email,
    string Login,
    string? ImageProfilUrl,
    bool EstAdministrateur)
{
    public static UtilisateurConnecteDto DepuisEntite(
        Utilisateur utilisateur,
        string? imageProfilUrl = null,
        bool estAdministrateur = false)
    {
        return new UtilisateurConnecteDto(
            utilisateur.UtilisateurId,
            utilisateur.Email,
            utilisateur.Login,
            imageProfilUrl ?? utilisateur.ImageProfilUrl,
            estAdministrateur);
    }
}
