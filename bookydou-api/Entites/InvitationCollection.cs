namespace Bookydou.Api.Entites;

public sealed class InvitationCollection
{
    public int InvitationCollectionId { get; set; }
    public int CollectionId { get; set; }
    public int UtilisateurInviteurId { get; set; }
    public int UtilisateurInviteId { get; set; }
    public RoleMembreCollection Role { get; set; }
    public StatutInvitationCollection Statut { get; set; } = StatutInvitationCollection.EnAttente;
    public DateTime DateCreation { get; set; } = DateTime.UtcNow;
    public DateTime DateExpiration { get; set; } = DateTime.UtcNow.AddDays(7);
    public DateTime? DateTraitement { get; set; }

    public Collection Collection { get; set; } = null!;
    public Utilisateur UtilisateurInviteur { get; set; } = null!;
    public Utilisateur UtilisateurInvite { get; set; } = null!;
}
