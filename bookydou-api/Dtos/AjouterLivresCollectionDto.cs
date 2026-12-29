using System.ComponentModel.DataAnnotations;

namespace Bookydou.Api.Dtos;

public sealed class AjouterLivresCollectionDto
{
    [Required(ErrorMessage = "Sélectionnez au moins un livre.")]
    [MinLength(1, ErrorMessage = "Sélectionnez au moins un livre.")]
    [MaxLength(300, ErrorMessage = "Ajoutez au maximum 300 livres à la fois.")]
    public IReadOnlyList<CreerLivreDto> Livres { get; init; } = [];
}
