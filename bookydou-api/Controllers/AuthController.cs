using System.Security.Claims;
using Bookydou.Api.Configuration;
using Bookydou.Api.Donnees;
using Bookydou.Api.Dtos;
using Bookydou.Api.Entites;
using Bookydou.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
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

    public AuthController(BookydouDbContext contexte, IOptions<BaseDeDonneesOptions> baseDeDonneesOptions,
        ServiceAuthentificationUtilisateur serviceAuthentificationUtilisateur, ServiceGestionCollections serviceGestionCollections)
    {
        _contexte = contexte;
        _baseDeDonneesOptions = baseDeDonneesOptions.Value;
        _serviceAuthentificationUtilisateur = serviceAuthentificationUtilisateur;
        _serviceGestionCollections = serviceGestionCollections;
    }

    [Authorize]
    [HttpPost("inscription")]
    public Task<ActionResult<UtilisateurConnecteDto>> FinaliserInscriptionAsync(
        [FromBody] FinaliserInscriptionFirebaseDto demande, CancellationToken cancellationToken) =>
        SynchroniserCompteAsync(demande.Login, cancellationToken);

    [Authorize]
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

        await MettreAJourEmailAsync(utilisateur, cancellationToken);
        return Ok(ConstruireUtilisateurConnecte(utilisateur));
    }

    private async Task<ActionResult<UtilisateurConnecteDto>> SynchroniserCompteAsync(string? loginDemande, CancellationToken cancellationToken)
    {
        if (!_baseDeDonneesOptions.EstComplete()) return ConfigurationInvalide();

        var firebaseUid = _serviceAuthentificationUtilisateur.ObtenirFirebaseUid(User);
        var email = User.FindFirstValue("email");
        if (string.IsNullOrWhiteSpace(firebaseUid) || string.IsNullOrWhiteSpace(email))
            return Unauthorized(new { message = "Le jeton Firebase ne contient pas les informations attendues." });

        var utilisateur = await _serviceAuthentificationUtilisateur.ObtenirUtilisateurActifParFirebaseUidAsync(firebaseUid, cancellationToken);
        if (utilisateur is not null)
        {
            await MettreAJourEmailAsync(utilisateur, cancellationToken);
            return Ok(ConstruireUtilisateurConnecte(utilisateur));
        }

        var login = string.IsNullOrWhiteSpace(loginDemande)
            ? await CreerLoginDisponibleAsync(email, cancellationToken)
            : loginDemande.Trim();

        if (await _contexte.Utilisateurs.AnyAsync(element => element.DateSuppression == null && (element.Email == email || element.Login == login), cancellationToken))
        {
            ModelState.AddModelError(nameof(FinaliserInscriptionFirebaseDto.Login), "Cet e-mail ou ce login est déjà utilisé.");
            return ValidationProblem(ModelState);
        }

        utilisateur = new Utilisateur { FirebaseUid = firebaseUid, Email = email, Login = login, DateCreation = DateTime.UtcNow, DateModification = DateTime.UtcNow };
        _contexte.Utilisateurs.Add(utilisateur);
        await _contexte.SaveChangesAsync(cancellationToken);
        await _serviceGestionCollections.InitialiserCollectionParDefautAsync(utilisateur, cancellationToken);
        return Ok(ConstruireUtilisateurConnecte(utilisateur));
    }

    private async Task MettreAJourEmailAsync(Utilisateur utilisateur, CancellationToken cancellationToken)
    {
        var emailFirebase = User.FindFirstValue("email");
        if (string.IsNullOrWhiteSpace(emailFirebase) || utilisateur.Email == emailFirebase) return;
        utilisateur.Email = emailFirebase;
        utilisateur.DateModification = DateTime.UtcNow;
        await _contexte.SaveChangesAsync(cancellationToken);
    }

    private async Task<string> CreerLoginDisponibleAsync(string email, CancellationToken cancellationToken)
    {
        var baseLogin = new string(email.TakeWhile(caractere => caractere != '@').Where(char.IsLetterOrDigit).ToArray());
        if (baseLogin.Length < 3) baseLogin = "lecteur";
        if (!char.IsLetter(baseLogin[0])) baseLogin = $"lecteur{baseLogin}";
        baseLogin = baseLogin[..Math.Min(baseLogin.Length, 42)];
        var login = baseLogin;
        var suffixe = 1;
        while (await _contexte.Utilisateurs.AnyAsync(element => element.Login == login, cancellationToken)) login = $"{baseLogin}{suffixe++}";
        return login;
    }

    private ObjectResult ConfigurationInvalide() => StatusCode(StatusCodes.Status503ServiceUnavailable, new { message = "La configuration de la base de données est incomplète." });

    private UtilisateurConnecteDto ConstruireUtilisateurConnecte(Utilisateur utilisateur) =>
        UtilisateurConnecteDto.DepuisEntite(utilisateur, AssistantImageProfilUtilisateur.ConstruireUrlAffichage(Request, utilisateur));
}
