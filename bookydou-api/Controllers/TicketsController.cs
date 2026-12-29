using Bookydou.Api.Dtos;
using Bookydou.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Bookydou.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/tickets")]
public sealed class TicketsController : ControllerBase
{
    private readonly ServiceAuthentificationUtilisateur _authentification;
    private readonly ServiceTickets _serviceTickets;

    public TicketsController(ServiceAuthentificationUtilisateur authentification, ServiceTickets serviceTickets)
    {
        _authentification = authentification;
        _serviceTickets = serviceTickets;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<TicketDto>>> ListerMesTicketsAsync(CancellationToken cancellationToken)
    {
        var utilisateurId = _authentification.ObtenirUtilisateurConnecteId(User);
        if (!utilisateurId.HasValue) return Unauthorized(new { message = "Connexion requise." });

        return Ok(await _serviceTickets.ListerPourUtilisateurAsync(utilisateurId.Value, cancellationToken));
    }

    [HttpPost]
    public async Task<ActionResult<TicketDto>> CreerAsync(
        [FromBody] CreerTicketDto demande,
        CancellationToken cancellationToken)
    {
        var utilisateurId = _authentification.ObtenirUtilisateurConnecteId(User);
        if (!utilisateurId.HasValue) return Unauthorized(new { message = "Connexion requise." });

        var ticket = await _serviceTickets.CreerAsync(utilisateurId.Value, demande, cancellationToken);
        return ticket is null
            ? StatusCode(
                StatusCodes.Status429TooManyRequests,
                new { message = "Vous avez envoyé beaucoup de messages aujourd'hui. Réessayez demain." })
            : StatusCode(StatusCodes.Status201Created, ticket);
    }
}
