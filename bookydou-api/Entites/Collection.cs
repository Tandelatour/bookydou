namespace Bookydou.Api.Entites;

public sealed class Collection
{
    public int CollectionId { get; set; }

    public string Nom { get; set; } = string.Empty;

    public string? Description { get; set; }

    public int UtilisateurId { get; set; }

    public DateTime DateCreation { get; set; } = DateTime.UtcNow;

    public DateTime? DateModification { get; set; }

    public DateTime? DateSuppression { get; set; }

    public Utilisateur? Utilisateur { get; set; }

    public ICollection<CollectionLivre> CollectionLivres { get; set; } = [];

    public ICollection<CollectionMembre> Membres { get; set; } = [];

    public ICollection<InvitationCollection> Invitations { get; set; } = [];
}
