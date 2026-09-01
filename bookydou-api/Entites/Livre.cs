namespace Bookydou.Api.Entites;

public sealed class Livre
{
    public int LivreId { get; set; }

    public string Isbn { get; set; } = string.Empty;

    public string Titre { get; set; } = string.Empty;

    public string AuteurTexte { get; set; } = string.Empty;

    public string? Description { get; set; }

    public string? Editeur { get; set; }

    public int? EditionId { get; set; }

    public string? Tome { get; set; }

    public string? ImageUrl { get; set; }

    public byte[]? ImageCouvertureDonnees { get; set; }

    public string? ImageCouvertureTypeMime { get; set; }

    public DateTime? DatePublication { get; set; }

    public int? Note { get; set; }

    public DateTime DateCreation { get; set; } = DateTime.UtcNow;

    public DateTime? DateModification { get; set; }

    public DateTime? DateSuppression { get; set; }

    public Edition? Edition { get; set; }

    public ICollection<Auteur> Auteurs { get; set; } = [];

    public ICollection<Genre> Genres { get; set; } = [];

    public ICollection<CollectionLivre> CollectionLivres { get; set; } = [];
}
