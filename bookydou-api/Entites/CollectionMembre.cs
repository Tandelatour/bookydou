namespace Bookydou.Api.Entites;

public sealed class CollectionMembre
{
    public int CollectionId { get; set; }
    public int UtilisateurId { get; set; }
    public RoleMembreCollection Role { get; set; }
    public DateTime DateAjout { get; set; } = DateTime.UtcNow;

    public Collection Collection { get; set; } = null!;
    public Utilisateur Utilisateur { get; set; } = null!;
}
