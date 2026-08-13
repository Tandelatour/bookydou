using System.ComponentModel.DataAnnotations;

namespace Bookydou.Api.Dtos;

public sealed class ConnexionUtilisateurDto
{
    [Required(ErrorMessage = "Le login ou l'e-mail est obligatoire.")]
    [StringLength(255, MinimumLength = 3, ErrorMessage = "Le login ou l'e-mail est invalide.")]
    public string LoginOuEmail { get; init; } = string.Empty;

    [Required(ErrorMessage = "Le mot de passe est obligatoire.")]
    [StringLength(50, MinimumLength = 6, ErrorMessage = "Le mot de passe est invalide.")]
    public string MotDePasse { get; init; } = string.Empty;

    public bool SeSouvenirDeMoi { get; init; }
}
