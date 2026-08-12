using System.ComponentModel.DataAnnotations;

namespace Bookydou.Api.Dtos;

public sealed class ChangerMotDePasseUtilisateurDto : IValidatableObject
{
    [Required(ErrorMessage = "Le mot de passe actuel est obligatoire.")]
    [StringLength(50, MinimumLength = 6, ErrorMessage = "Le mot de passe actuel est invalide.")]
    public string MotDePasseActuel { get; init; } = string.Empty;

    [Required(ErrorMessage = "Le nouveau mot de passe est obligatoire.")]
    [StringLength(50, MinimumLength = 6, ErrorMessage = "Le nouveau mot de passe doit avoir entre 6 et 50 caractères.")]
    public string NouveauMotDePasse { get; init; } = string.Empty;

    [Required(ErrorMessage = "La confirmation du nouveau mot de passe est obligatoire.")]
    [StringLength(50, MinimumLength = 6, ErrorMessage = "La confirmation du nouveau mot de passe doit avoir entre 6 et 50 caractères.")]
    public string ConfirmerNouveauMotDePasse { get; init; } = string.Empty;

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (NouveauMotDePasse != ConfirmerNouveauMotDePasse)
        {
            yield return new ValidationResult(
                "La confirmation du nouveau mot de passe ne correspond pas.",
                [nameof(ConfirmerNouveauMotDePasse)]);
        }
    }
}
