using Bookydou.Api.Configuration;
using Bookydou.Api.Dtos;
using Bookydou.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace Bookydou.Api.Controllers;

[ApiController]
[Route("auth")]
public sealed class AuthController : ControllerBase
{
    private readonly ServiceAuthentificationUtilisateur _serviceAuthentificationUtilisateur;
    private readonly BaseDeDonneesOptions _baseDeDonneesOptions;

    public AuthController(
        ServiceAuthentificationUtilisateur serviceAuthentificationUtilisateur,
        IOptions<BaseDeDonneesOptions> baseDeDonneesOptions)
    {
        _serviceAuthentificationUtilisateur = serviceAuthentificationUtilisateur;
        _baseDeDonneesOptions = baseDeDonneesOptions.Value;
    }

    [HttpPost("connexion")]
    public async Task<ActionResult<UtilisateurConnecteDto>> ConnectAsync(
        [FromBody] ConnexionUtilisateurDto demande,
        CancellationToken cancellationToken)
    {
        if (!_baseDeDonneesOptions.EstComplete())
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                message = "La configuration de la base de données est incomplète."
            });
        }

        var utilisateur = await _serviceAuthentificationUtilisateur.AuthentifierAsync(
            demande.LoginOuEmail,
            demande.MotDePasse,
            cancellationToken);

        if (utilisateur is null)
        {
            return Unauthorized(new
            {
                message = "Identifiants incorrects."
            });
        }

        await _serviceAuthentificationUtilisateur.ConnecterAsync(HttpContext, utilisateur);

        return Ok(ConstruireUtilisateurConnecte(utilisateur));
    }

    [Authorize]
    [HttpPost("deconnexion")]
    public async Task<IActionResult> DeconnectAsync()
    {
        await _serviceAuthentificationUtilisateur.DeconnecterAsync(HttpContext);
        return NoContent();
    }

    [Authorize]
    [HttpGet("moi")]
    public async Task<ActionResult<UtilisateurConnecteDto>> GetCurrentAsync(CancellationToken cancellationToken)
    {
        if (!_baseDeDonneesOptions.EstComplete())
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                message = "La configuration de la base de données est incomplète."
            });
        }

        var utilisateur = await _serviceAuthentificationUtilisateur.ObtenirUtilisateurActifAsync(User, cancellationToken);

        if (utilisateur is null)
        {
            return Unauthorized(new
            {
                message = "Connexion requise."
            });
        }

        return Ok(ConstruireUtilisateurConnecte(utilisateur));
    }

    private UtilisateurConnecteDto ConstruireUtilisateurConnecte(Bookydou.Api.Entites.Utilisateur utilisateur)
    {
        var imageProfilUrl = AssistantImageProfilUtilisateur.ConstruireUrlAffichage(Request, utilisateur);
        return UtilisateurConnecteDto.DepuisEntite(utilisateur, imageProfilUrl);
    }
}
