using Bookydou.Api.Donnees;
using Bookydou.Api.Dtos;
using Bookydou.Api.Entites;
using Microsoft.EntityFrameworkCore;

namespace Bookydou.Api.Services;

public sealed class ServiceTickets
{
    private const int NombreMaximumTicketsParJour = 20;
    private const int NombreMaximumTicketsAffiches = 100;
    private readonly BookydouDbContext _contexte;

    public ServiceTickets(BookydouDbContext contexte)
    {
        _contexte = contexte;
    }

    // Renvoie null lorsque l'utilisateur a atteint la limite quotidienne d'envois.
    public async Task<TicketDto?> CreerAsync(
        int utilisateurId,
        CreerTicketDto demande,
        CancellationToken cancellationToken)
    {
        var debutPeriode = DateTime.UtcNow.AddDays(-1);
        var nombreRecents = await _contexte.Tickets.CountAsync(
            ticket => ticket.UtilisateurId == utilisateurId && ticket.DateCreation > debutPeriode,
            cancellationToken);
        if (nombreRecents >= NombreMaximumTicketsParJour)
        {
            return null;
        }

        var ticket = new Ticket
        {
            UtilisateurId = utilisateurId,
            Type = demande.Type,
            Titre = demande.Titre.Trim(),
            Description = demande.Description.Trim(),
            Page = string.IsNullOrWhiteSpace(demande.Page) ? null : demande.Page.Trim(),
        };
        _contexte.Tickets.Add(ticket);
        await _contexte.SaveChangesAsync(cancellationToken);

        return new TicketDto(
            ticket.TicketId, ticket.Type, ticket.Statut, ticket.Titre, ticket.Description, ticket.DateCreation);
    }

    public async Task<IReadOnlyList<TicketDto>> ListerPourUtilisateurAsync(
        int utilisateurId,
        CancellationToken cancellationToken) =>
        await _contexte.Tickets
            .AsNoTracking()
            .Where(ticket => ticket.UtilisateurId == utilisateurId)
            .OrderByDescending(ticket => ticket.TicketId)
            .Take(NombreMaximumTicketsAffiches)
            .Select(ticket => new TicketDto(
                ticket.TicketId, ticket.Type, ticket.Statut, ticket.Titre, ticket.Description, ticket.DateCreation))
            .ToListAsync(cancellationToken);

    public async Task<ListeTicketsAdministrationDto> ListerPourAdministrationAsync(
        bool clos,
        CancellationToken cancellationToken)
    {
        var tickets = _contexte.Tickets
            .AsNoTracking()
            .Where(ticket => (ticket.Statut == StatutTicket.Termine || ticket.Statut == StatutTicket.Refuse) == clos);
        var nombreTotal = await tickets.CountAsync(cancellationToken);
        var ticketsAffiches = await tickets
            .OrderByDescending(ticket => ticket.TicketId)
            .Take(NombreMaximumTicketsAffiches)
            .Select(ticket => new TicketAdministrationDto(
                ticket.TicketId,
                ticket.Type,
                ticket.Statut,
                ticket.Titre,
                ticket.Description,
                ticket.Page,
                ticket.Utilisateur.Login,
                ticket.Utilisateur.Email,
                ticket.DateCreation))
            .ToListAsync(cancellationToken);

        return new ListeTicketsAdministrationDto(nombreTotal, ticketsAffiches);
    }

    public async Task<bool> ModifierStatutAsync(
        int ticketId,
        StatutTicket statut,
        CancellationToken cancellationToken)
    {
        var ticket = await _contexte.Tickets.FindAsync([ticketId], cancellationToken);
        if (ticket is null)
        {
            return false;
        }

        ticket.Statut = statut;
        ticket.DateModification = DateTime.UtcNow;
        await _contexte.SaveChangesAsync(cancellationToken);
        return true;
    }
}
