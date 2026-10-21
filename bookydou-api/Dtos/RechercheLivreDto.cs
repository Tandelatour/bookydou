using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Bookydou.Api.Dtos;

public sealed class RechercheLivreDto
{
    [Required(ErrorMessage = "La recherche est obligatoire.")]
    [StringLength(255, MinimumLength = 1, ErrorMessage = "La recherche est invalide.")]
    public string Terme { get; init; } = string.Empty;

    [JsonRequired]
    public bool EstAutocompletion { get; init; }
}
