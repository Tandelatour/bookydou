using System.ComponentModel.DataAnnotations;

namespace Bookydou.Api.Dtos;

public sealed class FinaliserInscriptionFirebaseDto
{
    [Required(ErrorMessage = "Le login ne doit pas être vide.")]
    [StringLength(50, MinimumLength = 3, ErrorMessage = "Le login doit avoir entre 3 et 50 caractères.")]
    [RegularExpression("^[A-Za-z][A-Za-z0-9.-]*[A-Za-z0-9]$", ErrorMessage = "Le login doit commencer par une lettre, ne doit contenir que des lettres, des chiffres, des points et des tirets, et doit se terminer par une lettre ou un chiffre.")]
    public string Login { get; init; } = string.Empty;
}
