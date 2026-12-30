using System.Security.Claims;
using Bookydou.Api.Configuration;
using Bookydou.Api.Donnees;
using Bookydou.Api.Dtos;
using Bookydou.Api.Entites;
using Bookydou.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Bookydou.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly BaseDeDonneesOptions _baseDeDonneesOptions;
    private readonly BookydouDbContext _contexte;
    private readonly ServiceAuthentificationUtilisateur _serviceAuthentificationUtilisateur;
    private readonly ServiceGestionCollections _serviceGestionCollections;
    private readonly ServiceCycleVieUtilisateur _serviceCycleVieUtilisateur;
    private readonly AdministrationOptions _administrationOptions;
    private readonly ServiceVerificationAntiRobot _serviceVerificationAntiRobot;

    public AuthController(BookydouDbContext contexte, IOptions<BaseDeDonneesOptions> baseDeDonneesOptions,
        ServiceAuthentificationUtilisateur serviceAuthentificationUtilisateur, ServiceGestionCollections serviceGestionCollections,
        ServiceCycleVieUtilisateur serviceCycleVieUtilisateur, IOptions<AdministrationOptions> administrationOptions,
        ServiceVerificationAntiRobot serviceVerificationAntiRobot)
    {
        _contexte = contexte;
        _baseDeDonneesOptions = baseDeDonneesOptions.Value;
        _serviceAuthentificationUtilisateur = serviceAuthentificationUtilisateur;
        _serviceGestionCollections = serviceGestionCollections;
        _serviceCycleVieUtilisateur = serviceCycleVieUtilisateur;
        _administrationOptions = administrationOptions.Value;
        _serviceVerificationAntiRobot = serviceVerificationAntiRobot;
    }

    // Clé publique du contrôle anti-robot, absente quand il n'est pas activé.
    [HttpGet("anti-robot")]
    public ActionResult<ConfigurationAntiRobotDto> ObtenirConfigurationAntiRobot() =>
        Ok(new ConfigurationAntiRobotDto(_serviceVerificationAntiRobot.CleSite));

    [Authorize]
    [EnableRateLimiting(LimitationRequetes.CreationCompte)]
    [HttpPost("inscription")]
    public Task<ActionResult<UtilisateurConnecteDto>> FinaliserInscriptionAsync(
        [FromBody] FinaliserInscriptionFirebaseDto demande, CancellationToken cancellationToken) =>
        SynchroniserCompteAsync(demande.Login, cancellationToken);

    [Authorize]
    [EnableRateLimiting(LimitationRequetes.CreationCompte)]
    [HttpPost("synchroniser")]
    public Task<ActionResult<UtilisateurConnecteDto>> SynchroniserCompteAsync(CancellationToken cancellationToken) =>
        SynchroniserCompteAsync(null, cancellationToken);

    [Authorize]
    [HttpGet("moi")]
    public async Task<ActionResult<UtilisateurConnecteDto>> GetCurrentAsync(CancellationToken cancellationToken)
    {
        if (!_baseDeDonneesOptions.EstComplete()) return ConfigurationInvalide();

        var utilisateur = await _serviceAuthentificationUtilisateur.ObtenirUtilisateurActifAsync(User, cancellationToken);
        if (utilisateur is null) return Unauthorized(new { message = "Compte Bookydou introuvable." });

        if (!await MettreAJourEmailAsync(utilisateur, cancellationToken))
        {
            return Conflict(new { message = "Cet e-mail est déjà associé à un autre compte Bookydou." });
        }
        return Ok(ConstruireUtilisateurConnecte(utilisateur));
    }

    private async Task<ActionResult<UtilisateurConnecteDto>> SynchroniserCompteAsync(string? loginDemande, CancellationToken cancellationToken)
    {
        if (!_baseDeDonneesOptions.EstComplete()) return ConfigurationInvalide();

        var firebaseUid = _serviceAuthentificationUtilisateur.ObtenirFirebaseUid(User);
        var email = User.FindFirstValue("email");
        if (string.IsNullOrWhiteSpace(firebaseUid) || string.IsNullOrWhiteSpace(email))
            return Unauthorized(new { message = "Le jeton Firebase ne contient pas les informations attendues." });

        var utilisateur = await _serviceAuthentificationUtilisateur.ObtenirUtilisateurParFirebaseUidAsync(firebaseUid, cancellationToken);
        if (utilisateur is not null && utilisateur.DateSuppression is null)
        {
            if (!await MettreAJourEmailAsync(utilisateur, cancellationToken))
            {
                return Conflict(new { message = "Cet e-mail est déjà associé à un autre compte Bookydou." });
            }
            return Ok(ConstruireUtilisateurConnecte(utilisateur));
        }

        var jetonAntiRobot = Request.Headers[ServiceVerificationAntiRobot.EnTeteJeton].FirstOrDefault();
        if (!await _serviceVerificationAntiRobot.AutoriserCreationCompteAsync(User, jetonAntiRobot, cancellationToken))
            return BadRequest(new { message = "La vérification anti-robot n'a pas abouti. Rechargez la page, puis réessayez." });

        var login = string.IsNullOrWhiteSpace(loginDemande)
            ? await CreerLoginDisponibleAsync(email, utilisateur?.UtilisateurId, cancellationToken)
            : loginDemande.Trim();
        var utilisateurIdExclu = utilisateur?.UtilisateurId ?? -1;
        await _serviceCycleVieUtilisateur.LibererIdentifiantsComptesSupprimesAsync(email, login, utilisateurIdExclu, cancellationToken);

        if (await _contexte.Utilisateurs.AnyAsync(element => element.UtilisateurId != utilisateurIdExclu && (element.Email == email || element.Login == login), cancellationToken))
        {
            ModelState.AddModelError(nameof(FinaliserInscriptionFirebaseDto.Login), "Cet e-mail ou ce login est déjà utilisé.");
            return ValidationProblem(ModelState);
        }

        if (utilisateur is not null)
        {
            await _serviceCycleVieUtilisateur.ReactiverCompteAsync(utilisateur, email, login, cancellationToken);
            return Ok(ConstruireUtilisateurConnecte(utilisateur));
        }

        utilisateur = new Utilisateur { FirebaseUid = firebaseUid, Email = email, Login = login, DateCreation = DateTime.UtcNow, DateModification = DateTime.UtcNow };
        _contexte.Utilisateurs.Add(utilisateur);
        await _contexte.SaveChangesAsync(cancellationToken);
        await _serviceGestionCollections.InitialiserCollectionParDefautAsync(utilisateur, cancellationToken);
        return Ok(ConstruireUtilisateurConnecte(utilisateur));
    }

    private async Task<bool> MettreAJourEmailAsync(Utilisateur utilisateur, CancellationToken cancellationToken)
    {
        var emailFirebase = User.FindFirstValue("email");
        if (string.IsNullOrWhiteSpace(emailFirebase) || utilisateur.Email == emailFirebase) return true;

        var emailDejaUtilise = await _contexte.Utilisateurs.AnyAsync(
            element => element.UtilisateurId != utilisateur.UtilisateurId && element.Email == emailFirebase,
            cancellationToken);
        if (emailDejaUtilise) return false;

        utilisateur.Email = emailFirebase;
        utilisateur.DateModification = DateTime.UtcNow;
        await _contexte.SaveChangesAsync(cancellationToken);
        return true;
    }

    private async Task<string> CreerLoginDisponibleAsync(string email, int? utilisateurIdExclu, CancellationToken cancellationToken)
    {
        var baseLogin = new string(email.TakeWhile(caractere => caractere != '@').Where(char.IsLetterOrDigit).ToArray());
        if (baseLogin.Length < 3) baseLogin = "lecteur";
        if (!char.IsLetter(baseLogin[0])) baseLogin = $"lecteur{baseLogin}";
        baseLogin = baseLogin[..Math.Min(baseLogin.Length, 42)];
        var login = baseLogin;
        var suffixe = 1;
        while (await _contexte.Utilisateurs.AnyAsync(element => element.UtilisateurId != utilisateurIdExclu && element.Login == login, cancellationToken)) login = $"{baseLogin}{suffixe++}";
        return login;
    }

    private ObjectResult ConfigurationInvalide() => StatusCode(StatusCodes.Status503ServiceUnavailable, new { message = "La configuration de la base de données est incomplète." });

    private UtilisateurConnecteDto ConstruireUtilisateurConnecte(Utilisateur utilisateur) =>
        UtilisateurConnecteDto.DepuisEntite(
            utilisateur,
            AssistantImageProfilUtilisateur.ConstruireUrlAffichage(Request, utilisateur),
            _administrationOptions.EstAdministrateur(_serviceAuthentificationUtilisateur.ObtenirFirebaseUid(User)));
}
