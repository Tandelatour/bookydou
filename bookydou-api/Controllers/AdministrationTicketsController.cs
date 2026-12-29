using Bookydou.Api.Dtos;
using Bookydou.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Bookydou.Api.Controllers;

[ApiController]
[Authorize(Policy = "Administration")]
[Route("api/administration/tickets")]
public sealed class AdministrationTicketsController : ControllerBase
{
    private readonly ServiceTickets _serviceTickets;

    public AdministrationTicketsController(ServiceTickets serviceTickets)
    {
        _serviceTickets = serviceTickets;
    }

    [HttpGet]
    public async Task<ActionResult<ListeTicketsAdministrationDto>> ListerAsync(
        [FromQuery] bool clos,
        CancellationToken cancellationToken) =>
        Ok(await _serviceTickets.ListerPourAdministrationAsync(clos, cancellationToken));

    [HttpPut("{ticketId:int}/statut")]
    public async Task<IActionResult> ModifierStatutAsync(
        int ticketId,
        [FromBody] ModifierStatutTicketDto demande,
        CancellationToken cancellationToken) =>
        await _serviceTickets.ModifierStatutAsync(ticketId, demande.Statut, cancellationToken)
            ? NoContent()
            : NotFound(new { message = "Ticket introuvable." });
}
