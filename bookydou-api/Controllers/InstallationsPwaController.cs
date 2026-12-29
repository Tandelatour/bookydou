using Bookydou.Api.Configuration;
using Bookydou.Api.Donnees;
using Bookydou.Api.Dtos;
using Bookydou.Api.Entites;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace Bookydou.Api.Controllers;

[ApiController]
[Route("api/pwa/installations")]
public sealed class InstallationsPwaController : ControllerBase
{
    private readonly BookydouDbContext _contexte;

    public InstallationsPwaController(BookydouDbContext contexte)
    {
        _contexte = contexte;
    }

    [EnableRateLimiting(LimitationRequetes.InstallationPwa)]
    [HttpPost]
    public async Task<IActionResult> EnregistrerAsync(
        [FromBody] EnregistrerInstallationPwaDto demande,
        CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var installationDejaEnregistree = await _contexte.InstallationsPwa
            .AnyAsync(
                installation => installation.IdentifiantInstallation == demande.IdentifiantInstallation,
                cancellationToken);

        if (!installationDejaEnregistree)
        {
            _contexte.InstallationsPwa.Add(new InstallationPwa
            {
                IdentifiantInstallation = demande.IdentifiantInstallation,
                Plateforme = demande.Plateforme,
            });
            await _contexte.SaveChangesAsync(cancellationToken);
        }

        return NoContent();
    }

    [HttpGet("nombre")]
    public async Task<ActionResult<NombreInstallationsPwaDto>> ObtenirNombreAsync(CancellationToken cancellationToken)
    {
        var nombreInstallations = await _contexte.InstallationsPwa.CountAsync(cancellationToken);
        return Ok(new NombreInstallationsPwaDto(nombreInstallations));
    }
}
