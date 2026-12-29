namespace Bookydou.Api.Entites;

// Note personnelle : une seule par utilisateur et par livre, quelle que soit la collection.
public sealed class NoteLivre
{
    public int LivreId { get; set; }

    public int UtilisateurId { get; set; }

    public int Note { get; set; }

    public DateTime DateModification { get; set; } = DateTime.UtcNow;

    public Livre Livre { get; set; } = null!;

    public Utilisateur Utilisateur { get; set; } = null!;
}
