using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed record TicketAdministrationDto(
    int TicketId,
    TypeTicket Type,
    StatutTicket Statut,
    string Titre,
    string Description,
    string? Page,
    string AuteurLogin,
    string AuteurEmail,
    DateTime DateCreation);

public sealed record ListeTicketsAdministrationDto(
    int NombreTotal,
    IReadOnlyList<TicketAdministrationDto> Tickets);
