using Bookydou.Api.Configuration;
using Bookydou.Api.Dtos;
using Bookydou.Api.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace Bookydou.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly ServiceAuthentificationUtilisateur _serviceAuthentificationUtilisateur;
    private readonly ServiceAuthentificationExterne _serviceAuthentificationExterne;
    private readonly BaseDeDonneesOptions _baseDeDonneesOptions;
    private readonly IConfiguration _configuration;

    public AuthController(
        ServiceAuthentificationUtilisateur serviceAuthentificationUtilisateur,
        ServiceAuthentificationExterne serviceAuthentificationExterne,
        IOptions<BaseDeDonneesOptions> baseDeDonneesOptions,
        IConfiguration configuration)
    {
        _serviceAuthentificationUtilisateur = serviceAuthentificationUtilisateur;
        _serviceAuthentificationExterne = serviceAuthentificationExterne;
        _baseDeDonneesOptions = baseDeDonneesOptions.Value;
        _configuration = configuration;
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

        await _serviceAuthentificationUtilisateur.ConnecterAsync(
            HttpContext,
            utilisateur,
            demande.SeSouvenirDeMoi);

        return Ok(ConstruireUtilisateurConnecte(utilisateur));
    }

    [HttpGet("externe/{fournisseur}")]
    public IActionResult DemarrerConnexionExterne(
        string fournisseur,
        [FromQuery] bool seSouvenirDeMoi = false,
        [FromQuery] string? retour = null)
    {
        var fournisseurNormalise = NormaliserFournisseur(fournisseur);
        var retourValide = NormaliserRetour(retour);

        if (fournisseurNormalise is null)
        {
            return Redirect(ConstruireUrlClient(retourValide, "fournisseur-inconnu"));
        }

        if (!ConfigurationExterneComplete(fournisseurNormalise))
        {
            return Redirect(ConstruireUrlClient(retourValide, "configuration-externe-incomplete"));
        }

        var urlRetour = Url.Action(
            nameof(TerminerConnexionExterne),
            "Auth",
            new
            {
                fournisseur = fournisseurNormalise,
                seSouvenirDeMoi,
                retour = retourValide,
            },
            Request.Scheme);

        if (string.IsNullOrWhiteSpace(urlRetour))
        {
            return Redirect(ConstruireUrlClient(retourValide, "compte-externe-invalide"));
        }

        return Challenge(new AuthenticationProperties
        {
            RedirectUri = urlRetour,
        }, fournisseurNormalise);
    }

    [HttpGet("externe/{fournisseur}/retour")]
    public async Task<IActionResult> TerminerConnexionExterne(
        string fournisseur,
        [FromQuery] bool seSouvenirDeMoi,
        [FromQuery] string? retour,
        CancellationToken cancellationToken)
    {
        var fournisseurNormalise = NormaliserFournisseur(fournisseur);
        var retourValide = NormaliserRetour(retour);

        if (fournisseurNormalise is null)
        {
            return Redirect(ConstruireUrlClient(retourValide, "fournisseur-inconnu"));
        }

        var resultatExterne = await HttpContext.AuthenticateAsync(ConstantesAuthentification.SchemaExterne);

        if (!resultatExterne.Succeeded || resultatExterne.Principal is null)
        {
            return Redirect(ConstruireUrlClient(retourValide, "compte-externe-invalide"));
        }

        var resultat = await _serviceAuthentificationExterne.ConnecterOuCreerAsync(
            fournisseurNormalise,
            resultatExterne.Principal,
            cancellationToken);

        await HttpContext.SignOutAsync(ConstantesAuthentification.SchemaExterne);

        if (!resultat.EstReussi || resultat.Utilisateur is null)
        {
            return Redirect(ConstruireUrlClient(
                retourValide,
                resultat.CodeErreur ?? "compte-externe-invalide"));
        }

        await _serviceAuthentificationUtilisateur.ConnecterAsync(
            HttpContext,
            resultat.Utilisateur,
            seSouvenirDeMoi);

        return Redirect(ConstruireUrlClient("/accueil-utilisateur"));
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

    private string ConstruireUrlClient(string chemin, string? erreurAuthentification = null)
    {
        var urlClient = _configuration["ClientApp:BaseUrl"]
            ?? _configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()?.FirstOrDefault()
            ?? "http://localhost:5173";

        var url = $"{urlClient.TrimEnd('/')}{chemin}";

        if (string.IsNullOrWhiteSpace(erreurAuthentification))
        {
            return url;
        }

        var separateur = url.Contains('?') ? "&" : "?";
        return $"{url}{separateur}erreurAuthentification={Uri.EscapeDataString(erreurAuthentification)}";
    }

    private bool ConfigurationExterneComplete(string fournisseur)
    {
        var section = fournisseur == ConstantesAuthentification.FournisseurGoogle
            ? "Google"
            : "Microsoft";

        return !string.IsNullOrWhiteSpace(_configuration[$"Authentication:{section}:ClientId"])
            && !string.IsNullOrWhiteSpace(_configuration[$"Authentication:{section}:ClientSecret"]);
    }

    private static string? NormaliserFournisseur(string fournisseur)
    {
        if (fournisseur.Equals("google", StringComparison.OrdinalIgnoreCase)
            || fournisseur.Equals(ConstantesAuthentification.FournisseurGoogle, StringComparison.OrdinalIgnoreCase))
        {
            return ConstantesAuthentification.FournisseurGoogle;
        }

        if (fournisseur.Equals("microsoft", StringComparison.OrdinalIgnoreCase)
            || fournisseur.Equals(ConstantesAuthentification.FournisseurMicrosoft, StringComparison.OrdinalIgnoreCase))
        {
            return ConstantesAuthentification.FournisseurMicrosoft;
        }

        return null;
    }

    private static string NormaliserRetour(string? retour)
    {
        return retour is "/inscription"
            ? "/inscription"
            : "/connexion";
    }
}
