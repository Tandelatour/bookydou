using System.ComponentModel.DataAnnotations;
using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed class ModifierStatutTicketDto
{
    [EnumDataType(typeof(StatutTicket), ErrorMessage = "Statut inconnu.")]
    public StatutTicket Statut { get; init; }
}
