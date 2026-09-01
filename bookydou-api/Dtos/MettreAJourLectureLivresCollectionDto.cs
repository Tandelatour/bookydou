using System.ComponentModel.DataAnnotations;

namespace Bookydou.Api.Dtos;

public sealed class MettreAJourLectureLivresCollectionDto
{
    [Required(ErrorMessage = "La liste de livres est obligatoire.")]
    [MinLength(1, ErrorMessage = "SÃ©lectionnez au moins un livre.")]
    public IReadOnlyList<int> LivreIds { get; init; } = [];

    public bool Lu { get; init; }
}
