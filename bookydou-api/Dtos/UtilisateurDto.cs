using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed record UtilisateurDto(
    int UtilisateurId,
    string Email,
    string Login,
    string? Nom,
    string? Prenom,
    string? ImageProfilUrl,
    DateTime DateCreation,
    DateTime? DateModification,
    DateTime? DateSuppression)
{
    public static UtilisateurDto DepuisEntite(Utilisateur utilisateur, string? imageProfilUrl = null)
    {
        return new UtilisateurDto(
            utilisateur.UtilisateurId,
            utilisateur.Email,
            utilisateur.Login,
            utilisateur.Nom,
            utilisateur.Prenom,
            imageProfilUrl ?? utilisateur.ImageProfilUrl,
            utilisateur.DateCreation,
            utilisateur.DateModification,
            utilisateur.DateSuppression);
    }
}
