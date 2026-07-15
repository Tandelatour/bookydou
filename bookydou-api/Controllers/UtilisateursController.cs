using Bookydou.Api.Configuration;
using Bookydou.Api.Donnees;
using Bookydou.Api.Dtos;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Bookydou.Api.Controllers;

[ApiController]
[Route("utilisateurs")]
public sealed class UtilisateursController : ControllerBase
{
    private readonly BookydouDbContext _contexte;
    private readonly BaseDeDonneesOptions _baseDeDonneesOptions;

    public UtilisateursController(
        BookydouDbContext contexte,
        IOptions<BaseDeDonneesOptions> baseDeDonneesOptions)
    {
        _contexte = contexte;
        _baseDeDonneesOptions = baseDeDonneesOptions.Value;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<UtilisateurDto>>> GetAllAsync(
        CancellationToken cancellationToken)
    {
        if (!_baseDeDonneesOptions.EstComplete())
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                message = "La configuration de la base de donnees est incomplete."
            });
        }

        var utilisateurs = await _contexte.Utilisateurs
            .AsNoTracking()
            .OrderBy(utilisateur => utilisateur.Login)
            .Select(utilisateur => UtilisateurDto.DepuisEntite(utilisateur))
            .ToListAsync(cancellationToken);

        return Ok(utilisateurs);
    }

    [HttpGet("{utilisateurId:int}")]
    public async Task<ActionResult<UtilisateurDto>> GetByIdAsync(
        int utilisateurId,
        CancellationToken cancellationToken)
    {
        if (!_baseDeDonneesOptions.EstComplete())
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                message = "La configuration de la base de donnees est incomplete."
            });
        }

        var utilisateur = await _contexte.Utilisateurs
            .AsNoTracking()
            .Where(element => element.UtilisateurId == utilisateurId)
            .Select(element => UtilisateurDto.DepuisEntite(element))
            .SingleOrDefaultAsync(cancellationToken);

        if (utilisateur is null)
        {
            return NotFound();
        }

        return Ok(utilisateur);
    }
}
