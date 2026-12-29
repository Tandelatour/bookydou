namespace Bookydou.Api.Entites;

// Problème signalé ou idée proposée par un utilisateur, suivi depuis l'administration.
public sealed class Ticket
{
    public const int LongueurMaximaleTitre = 150;
    public const int LongueurMaximaleDescription = 4000;
    public const int LongueurMaximalePage = 200;

    public int TicketId { get; set; }

    public int UtilisateurId { get; set; }

    public TypeTicket Type { get; set; }

    public StatutTicket Statut { get; set; } = StatutTicket.Nouveau;

    public string Titre { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    // Page consultée juste avant l'envoi, utile pour retrouver un problème.
    public string? Page { get; set; }

    public DateTime DateCreation { get; set; } = DateTime.UtcNow;

    public DateTime? DateModification { get; set; }

    public Utilisateur Utilisateur { get; set; } = null!;
}
