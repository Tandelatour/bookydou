using System.ComponentModel.DataAnnotations;

namespace Bookydou.Api.Dtos;

public sealed class CreerLivreDto
{
    [StringLength(32, ErrorMessage = "L'ISBN est invalide.")]
    public string? Isbn { get; init; }

    [Required(ErrorMessage = "Le titre est obligatoire.")]
    [StringLength(255, MinimumLength = 1, ErrorMessage = "Le titre est invalide.")]
    public string Titre { get; init; } = string.Empty;

    [Required(ErrorMessage = "L'auteur est obligatoire.")]
    [StringLength(255, MinimumLength = 1, ErrorMessage = "L'auteur est invalide.")]
    public string AuteurTexte { get; init; } = string.Empty;

    [StringLength(20000, ErrorMessage = "La description ne doit pas dépasser 20 000 caractères.")]
    public string? Description { get; init; }

    [StringLength(255, ErrorMessage = "L'éditeur ne doit pas dépasser 255 caractères.")]
    public string? Editeur { get; init; }

    [StringLength(150, ErrorMessage = "Le nom de l'édition ne doit pas dépasser 150 caractères.")]
    public string? EditionNom { get; init; }

    [StringLength(120, ErrorMessage = "Le tome ne doit pas dépasser 120 caractères.")]
    public string? Tome { get; init; }

    [StringLength(500, ErrorMessage = "L'URL de l'image ne doit pas dépasser 500 caractères.")]
    public string? ImageUrl { get; init; }

    public DateTime? DatePublication { get; init; }

    [Range(0, 5, ErrorMessage = "La note doit être comprise entre 0 et 5.")]
    public int? Note { get; init; }
}
