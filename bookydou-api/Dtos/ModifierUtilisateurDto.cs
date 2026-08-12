using System.ComponentModel.DataAnnotations;

namespace Bookydou.Api.Dtos;

public sealed class ModifierUtilisateurDto
{
    [Required(ErrorMessage = "L'adresse e-mail ne doit pas être vide.")]
    [EmailAddress(ErrorMessage = "Veuillez entrer une adresse e-mail valide.")]
    [StringLength(255, ErrorMessage = "L'adresse e-mail ne doit pas dépasser 255 caractères.")]
    public string Email { get; init; } = string.Empty;

    [Required(ErrorMessage = "Le login ne doit pas être vide.")]
    [StringLength(50, MinimumLength = 3, ErrorMessage = "Le login doit avoir entre 3 et 50 caractères.")]
    [RegularExpression(
        "^[A-Za-z][A-Za-z0-9.-]*[A-Za-z0-9]$",
        ErrorMessage = "Le login doit commencer par une lettre, ne doit contenir que des lettres, des chiffres, des points et des tirets, et doit se terminer par une lettre ou un chiffre.")]
    public string Login { get; init; } = string.Empty;

    [StringLength(100, ErrorMessage = "Le nom ne doit pas dépasser 100 caractères.")]
    public string? Nom { get; init; }

    [StringLength(100, ErrorMessage = "Le prénom ne doit pas dépasser 100 caractères.")]
    public string? Prenom { get; init; }

}
