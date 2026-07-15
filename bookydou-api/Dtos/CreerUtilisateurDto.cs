using System.ComponentModel.DataAnnotations;

namespace Bookydou.Api.Dtos;

public sealed class CreerUtilisateurDto : IValidatableObject
{
    [Required(ErrorMessage = "L'adresse email ne doit pas etre vide.")]
    [EmailAddress(ErrorMessage = "Veuillez entrer une adresse email valide.")]
    [StringLength(255, ErrorMessage = "L'adresse email ne doit pas depasser 255 caracteres.")]
    public string Email { get; init; } = string.Empty;

    [Required(ErrorMessage = "Le login ne doit pas etre vide.")]
    [StringLength(50, MinimumLength = 3, ErrorMessage = "Le login doit avoir entre 3 et 50 caracteres.")]
    [RegularExpression(
        "^[A-Za-z][A-Za-z0-9.-]*[A-Za-z0-9]$",
        ErrorMessage = "Le login doit commencer par une lettre, ne doit contenir que des lettres, des chiffres, des points et des tirets, et doit se terminer par une lettre ou un chiffre.")]
    public string Login { get; init; } = string.Empty;

    [Required(ErrorMessage = "Le mot de passe ne doit pas etre vide.")]
    [StringLength(50, MinimumLength = 6, ErrorMessage = "Le mot de passe doit avoir entre 6 et 50 caracteres.")]
    public string MotDePasse { get; init; } = string.Empty;

    [Required(ErrorMessage = "La confirmation du mot de passe ne doit pas etre vide.")]
    [StringLength(50, MinimumLength = 6, ErrorMessage = "La confirmation du mot de passe doit avoir entre 6 et 50 caracteres.")]
    public string ConfirmerMotDePasse { get; init; } = string.Empty;

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (MotDePasse != ConfirmerMotDePasse)
        {
            yield return new ValidationResult(
                "La confirmation du mot de passe ne correspond pas.",
                [nameof(ConfirmerMotDePasse)]);
        }
    }
}
