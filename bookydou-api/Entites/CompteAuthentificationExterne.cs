namespace Bookydou.Api.Entites;

public sealed class CompteAuthentificationExterne
{
    public int CompteAuthentificationExterneId { get; set; }

    public int UtilisateurId { get; set; }

    public string Fournisseur { get; set; } = string.Empty;

    public string IdentifiantFournisseur { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public DateTime DateCreation { get; set; } = DateTime.UtcNow;

    public DateTime? DateModification { get; set; }

    public Utilisateur Utilisateur { get; set; } = null!;
}
