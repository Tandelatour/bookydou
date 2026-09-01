namespace Bookydou.Api.Entites;

public sealed class LectureCollectionLivre
{
    public int CollectionId { get; set; }
    public int LivreId { get; set; }
    public int UtilisateurId { get; set; }
    public bool Lu { get; set; }
    public DateTime? DateModification { get; set; }

    public CollectionLivre CollectionLivre { get; set; } = null!;
    public Utilisateur Utilisateur { get; set; } = null!;
}
