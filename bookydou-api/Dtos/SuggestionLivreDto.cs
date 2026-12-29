namespace Bookydou.Api.Dtos;

public sealed record SuggestionLivreDto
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

    public string? Langue { get; init; }

    // Résultat peu connu, affiché seulement si l'utilisateur demande à voir la suite.
    public bool EstSecondaire { get; init; }

    public bool EstAjoutable => !string.IsNullOrWhiteSpace(Titre);
}
