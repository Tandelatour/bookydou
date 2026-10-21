using Bookydou.Api.Configuration;
using Bookydou.Api.Donnees;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Bookydou.Api.Controllers;

[ApiController]
[Route("api/health")]
public sealed class HealthController : ControllerBase
{
    private readonly BookydouDbContext _contexte;
    private readonly BaseDeDonneesOptions _baseDeDonneesOptions;
    private readonly IWebHostEnvironment _environnement;

    public HealthController(
        BookydouDbContext contexte,
        IOptions<BaseDeDonneesOptions> baseDeDonneesOptions,
        IWebHostEnvironment environnement)
    {
        _contexte = contexte;
        _baseDeDonneesOptions = baseDeDonneesOptions.Value;
        _environnement = environnement;
    }

    [HttpGet]
    public IActionResult Get()
    {
        return Ok(new
        {
            status = "ok",
            service = "Bookydou API"
        });
    }

    [HttpGet("database")]
    public async Task<IActionResult> GetDatabaseHealthAsync(CancellationToken cancellationToken)
    {
        if (!_environnement.IsDevelopment())
        {
            return NotFound();
        }

        if (!_baseDeDonneesOptions.EstComplete())
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                status = "configuration-manquante",
                configured = false
            });
        }

        try
        {
            var connexionDisponible = await _contexte.Database.CanConnectAsync(cancellationToken);

            if (!connexionDisponible)
            {
                return StatusCode(StatusCodes.Status503ServiceUnavailable, new
                {
                    status = "indisponible",
                    configured = true
                });
            }

            return Ok(new
            {
                status = "ok",
                configured = true
            });
        }
        catch (Exception exception)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                status = "erreur-connexion",
                configured = true,
                detail = exception.Message
            });
        }
    }
}
