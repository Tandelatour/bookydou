using System.ComponentModel.DataAnnotations;

namespace Bookydou.Api.Dtos;

public sealed class ModifierCollectionDto
{
    [Required(ErrorMessage = "Le nom de la collection est obligatoire.")]
    [StringLength(150, MinimumLength = 2, ErrorMessage = "Le nom de la collection doit avoir entre 2 et 150 caractères.")]
    public string Nom { get; init; } = string.Empty;

    [StringLength(1000, ErrorMessage = "La description ne doit pas dépasser 1000 caractères.")]
    public string? Description { get; init; }
}
