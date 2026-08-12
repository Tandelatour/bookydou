using System.ComponentModel.DataAnnotations;

namespace Bookydou.Api.Dtos;

public sealed class AjouterLivreDansCollectionDto
{
    [Range(1, int.MaxValue, ErrorMessage = "Le livre est obligatoire.")]
    public int LivreId { get; init; }
}
