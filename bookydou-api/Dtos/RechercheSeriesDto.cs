using System.ComponentModel.DataAnnotations;

namespace Bookydou.Api.Dtos;

public sealed class RechercheSeriesDto
{
    [Required(ErrorMessage = "La recherche est obligatoire.")]
    [StringLength(255, MinimumLength = 1, ErrorMessage = "La recherche est invalide.")]
    public string Terme { get; init; } = string.Empty;

    // Collection dans laquelle on vérifie les tomes déjà présents.
    public int? CollectionId { get; init; }
}
