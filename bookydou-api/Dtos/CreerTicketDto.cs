using System.ComponentModel.DataAnnotations;
using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed class CreerTicketDto
{
    [EnumDataType(typeof(TypeTicket), ErrorMessage = "Choisissez un problème ou une idée.")]
    public TypeTicket Type { get; init; }

    [Required(ErrorMessage = "Le titre est obligatoire.")]
    [StringLength(Ticket.LongueurMaximaleTitre, ErrorMessage = "Le titre est limité à 150 caractères.")]
    public string Titre { get; init; } = string.Empty;

    [Required(ErrorMessage = "La description est obligatoire.")]
    [StringLength(Ticket.LongueurMaximaleDescription, ErrorMessage = "La description est limitée à 4 000 caractères.")]
    public string Description { get; init; } = string.Empty;

    [StringLength(Ticket.LongueurMaximalePage)]
    public string? Page { get; init; }
}
