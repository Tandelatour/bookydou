using System.ComponentModel.DataAnnotations;

namespace Bookydou.Api.Dtos;

public sealed class NoterLivreDto
{
    // Une note absente efface la note personnelle.
    [Range(0, 5, ErrorMessage = "La note doit être comprise entre 0 et 5.")]
    public int? Note { get; init; }
}
