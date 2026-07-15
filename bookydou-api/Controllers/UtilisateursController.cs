using Bookydou.Api.Configuration;
using Bookydou.Api.Donnees;
using Bookydou.Api.Dtos;
using Bookydou.Api.Entites;
using Microsoft.AspNetCore.Identity;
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
    private readonly IPasswordHasher<Utilisateur> _passwordHasher;

    public UtilisateursController(
        BookydouDbContext contexte,
        IOptions<BaseDeDonneesOptions> baseDeDonneesOptions,
        IPasswordHasher<Utilisateur> passwordHasher)
    {
        _contexte = contexte;
        _baseDeDonneesOptions = baseDeDonneesOptions.Value;
        _passwordHasher = passwordHasher;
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
                message = "La configuration de la base de donnees est incomplete."
            });
        }

        var loginOuEmailNormalise = demande.LoginOuEmail.Trim();

        var utilisateur = await _contexte.Utilisateurs
            .AsNoTracking()
            .Where(element =>
                element.DateSuppression == null
                && (element.Login == loginOuEmailNormalise || element.Email == loginOuEmailNormalise))
            .SingleOrDefaultAsync(cancellationToken);

        if (utilisateur is null)
        {
            return Unauthorized(new
            {
                message = "Identifiants incorrects."
            });
        }

        var resultatVerification = _passwordHasher.VerifyHashedPassword(
            utilisateur,
            utilisateur.MotDePasseHash,
            demande.MotDePasse);

        if (resultatVerification == PasswordVerificationResult.Failed)
        {
            return Unauthorized(new
            {
                message = "Identifiants incorrects."
            });
        }

        return Ok(UtilisateurConnecteDto.DepuisEntite(utilisateur));
    }

    [HttpPost]
    public async Task<ActionResult<UtilisateurDto>> CreateAsync(
        [FromBody] CreerUtilisateurDto demande,
        CancellationToken cancellationToken)
    {
        if (!_baseDeDonneesOptions.EstComplete())
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                message = "La configuration de la base de donnees est incomplete."
            });
        }

        var emailNormalise = demande.Email.Trim();
        var loginNormalise = demande.Login.Trim();

        await AjouterErreursUniciteAsync(emailNormalise, loginNormalise, cancellationToken);

        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var utilisateur = new Utilisateur
        {
            Email = emailNormalise,
            Login = loginNormalise,
            DateCreation = DateTime.UtcNow,
            DateModification = DateTime.UtcNow,
        };

        utilisateur.MotDePasseHash = _passwordHasher.HashPassword(utilisateur, demande.MotDePasse);

        _contexte.Utilisateurs.Add(utilisateur);
        await _contexte.SaveChangesAsync(cancellationToken);

        return Ok(UtilisateurDto.DepuisEntite(utilisateur));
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
            .Where(utilisateur => utilisateur.DateSuppression == null)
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

    private async Task AjouterErreursUniciteAsync(
        string email,
        string login,
        CancellationToken cancellationToken)
    {
        var utilisateurExistant = await _contexte.Utilisateurs
            .AsNoTracking()
            .Where(utilisateur => utilisateur.Email == email || utilisateur.Login == login)
            .Select(utilisateur => new
            {
                utilisateur.Email,
                utilisateur.Login,
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (utilisateurExistant is null)
        {
            return;
        }

        if (utilisateurExistant.Email == email)
        {
            ModelState.AddModelError(nameof(CreerUtilisateurDto.Email), "Un utilisateur avec cet email existe deja.");
        }

        if (utilisateurExistant.Login == login)
        {
            ModelState.AddModelError(nameof(CreerUtilisateurDto.Login), "Un utilisateur avec ce login existe deja.");
        }
    }
}
