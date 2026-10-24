namespace Bookydou.Api.Dtos;

public sealed class SuggestionLivreDto
{
    public string? Isbn { get; init; }

    public string Titre { get; init; } = string.Empty;

    public string AuteurTexte { get; init; } = string.Empty;

    public string? Description { get; init; }

    public string? Editeur { get; init; }

    public string? EditionNom { get; init; }

    public string? Tome { get; init; }

    public string? ImageUrl { get; init; }

    public DateTime? DatePublication { get; init; }

    public int? Note { get; init; }

    public string? Langue { get; init; }

    public bool EstAjoutable => !string.IsNullOrWhiteSpace(Titre);
}
