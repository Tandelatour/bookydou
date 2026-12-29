using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed record TicketDto(
    int TicketId,
    TypeTicket Type,
    StatutTicket Statut,
    string Titre,
    string Description,
    DateTime DateCreation);
