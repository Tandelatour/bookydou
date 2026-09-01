namespace Bookydou.Api.Entites;

public sealed class CollectionLivre
{
    public int CollectionId { get; set; }

    public int LivreId { get; set; }

    public DateTime DateCreation { get; set; } = DateTime.UtcNow;

    public DateTime? DateModification { get; set; }

    public Collection Collection { get; set; } = null!;

    public Livre Livre { get; set; } = null!;

    public ICollection<LectureCollectionLivre> Lectures { get; set; } = [];
}
