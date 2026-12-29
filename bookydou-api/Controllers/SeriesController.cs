using Bookydou.Api.Configuration;
using Bookydou.Api.Dtos;
using Bookydou.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Bookydou.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/series")]
public sealed class SeriesController : ControllerBase
{
    private const int NombreMaxPropositions = 3;

    private readonly ServiceRechercheSeries _serviceRechercheSeries;

    public SeriesController(ServiceRechercheSeries serviceRechercheSeries)
    {
        _serviceRechercheSeries = serviceRechercheSeries;
    }

    // Noms de séries proposés pendant la frappe, tolérants aux fautes d'orthographe.
    [HttpGet("propositions")]
    public ActionResult<IReadOnlyList<string>> Proposer([FromQuery] string? terme)
    {
        return Ok(AssistantNomsSeries.Proposer(AssistantTitreSerie.RetirerNumeroTome(terme ?? string.Empty), NombreMaxPropositions));
    }

    [EnableRateLimiting(LimitationRequetes.RechercheSeries)]
    [HttpPost("recherche")]
    public async Task<ActionResult<ResultatRechercheSeriesDto>> RechercherAsync(
        [FromBody] RechercheSeriesDto demande,
        CancellationToken cancellationToken)
    {
        return Ok(await _serviceRechercheSeries.RechercherAsync(demande.Terme, demande.CollectionId, User, cancellationToken));
    }
}
