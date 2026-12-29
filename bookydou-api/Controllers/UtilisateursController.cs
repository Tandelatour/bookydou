using Bookydou.Api.Configuration;
using Bookydou.Api.Donnees;
using Bookydou.Api.Dtos;
using Bookydou.Api.Entites;
using Bookydou.Api.Services;
using Bookydou.Api.Validations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Bookydou.Api.Controllers;

[ApiController]
[Route("api/utilisateurs")]
public sealed class UtilisateursController : ControllerBase
{
    private readonly BaseDeDonneesOptions _baseDeDonneesOptions;
    private readonly BookydouDbContext _contexte;
    private readonly ServiceAuthentificationUtilisateur _serviceAuthentificationUtilisateur;
    private readonly ServiceCycleVieUtilisateur _serviceCycleVieUtilisateur;

    public UtilisateursController(
        BookydouDbContext contexte,
        IOptions<BaseDeDonneesOptions> baseDeDonneesOptions,
        ServiceAuthentificationUtilisateur serviceAuthentificationUtilisateur,
        ServiceCycleVieUtilisateur serviceCycleVieUtilisateur)
    {
        _contexte = contexte;
        _baseDeDonneesOptions = baseDeDonneesOptions.Value;
        _serviceAuthentificationUtilisateur = serviceAuthentificationUtilisateur;
        _serviceCycleVieUtilisateur = serviceCycleVieUtilisateur;
    }

    [Authorize]
    [HttpGet("moi")]
    public async Task<ActionResult<UtilisateurDto>> GetCurrentAsync(CancellationToken cancellationToken)
    {
        if (!VerifierConfiguration())
        {
            return ConfigurationInvalide();
        }

        var utilisateur = await _serviceAuthentificationUtilisateur.ObtenirUtilisateurActifAsync(User, cancellationToken);

        if (utilisateur is null)
        {
            return ConnexionRequise();
        }

        return Ok(ConstruireProfil(utilisateur));
    }

    [Authorize]
    [HttpPatch("moi")]
    public async Task<ActionResult<UtilisateurDto>> UpdateCurrentAsync(
        [FromBody] ModifierUtilisateurDto demande,
        CancellationToken cancellationToken)
    {
        if (!VerifierConfiguration())
        {
            return ConfigurationInvalide();
        }

        var utilisateur = await _serviceAuthentificationUtilisateur.ObtenirUtilisateurActifAsync(User, cancellationToken);

        if (utilisateur is null)
        {
            return ConnexionRequise();
        }

        var loginNormalise = demande.Login.Trim();

        await AjouterErreursUniciteAsync(utilisateur.Email, loginNormalise, utilisateur.UtilisateurId, cancellationToken);

        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        utilisateur.Login = loginNormalise;
        utilisateur.Nom = NettoyerValeurOptionnelle(demande.Nom);
        utilisateur.Prenom = NettoyerValeurOptionnelle(demande.Prenom);
        utilisateur.DateModification = DateTime.UtcNow;

        await _contexte.SaveChangesAsync(cancellationToken);
        return Ok(ConstruireProfil(utilisateur));
    }

    [Authorize]
    [RequestFormLimits(MultipartBodyLengthLimit = AssistantImageProfilUtilisateur.TailleMaxOctets + ValidationImage.MargeFormulaireOctets)]
    [RequestSizeLimit(AssistantImageProfilUtilisateur.TailleMaxOctets + ValidationImage.MargeFormulaireOctets)]
    [EnableRateLimiting(LimitationRequetes.EnvoiImage)]
    [HttpPost("moi/image")]
    public async Task<ActionResult<UtilisateurDto>> UploadCurrentProfileImageAsync(
        [FromForm] TeleverserImageProfilDto demande,
        CancellationToken cancellationToken)
    {
        if (!VerifierConfiguration())
        {
            return ConfigurationInvalide();
        }

        var utilisateur = await _serviceAuthentificationUtilisateur.ObtenirUtilisateurActifAsync(User, cancellationToken);

        if (utilisateur is null)
        {
            return ConnexionRequise();
        }

        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var imageProfil = demande.ImageProfil;

        if (imageProfil is null || imageProfil.Length == 0)
        {
            return ImageProfilInvalide("Ajoutez une image de profil avant d'enregistrer.");
        }

        if (imageProfil.Length > AssistantImageProfilUtilisateur.TailleMaxOctets)
        {
            return ImageProfilInvalide("L'image de profil ne doit pas dépasser 2 Mo.");
        }

        if (!AssistantImageProfilUtilisateur.EstTypeMimeAutorise(imageProfil.ContentType))
        {
            return ImageProfilInvalide("Utilisez une image JPG, PNG ou WebP.");
        }

        await using var fluxImage = imageProfil.OpenReadStream();
        using var memoire = new MemoryStream();
        await fluxImage.CopyToAsync(memoire, cancellationToken);

        var donnees = memoire.ToArray();
        var typeMime = ValidationImage.DetecterTypeMime(donnees);
        if (typeMime is null)
        {
            return ImageProfilInvalide("Utilisez une image JPG, PNG ou WebP.");
        }

        utilisateur.ImageProfilDonnees = donnees;
        utilisateur.ImageProfilTypeMime = typeMime;
        utilisateur.ImageProfilUrl = null;
        utilisateur.DateModification = DateTime.UtcNow;

        await _contexte.SaveChangesAsync(cancellationToken);
        return Ok(ConstruireProfil(utilisateur));
    }

    [Authorize]
    [HttpGet("{utilisateurId:int}/image")]
    public async Task<IActionResult> GetProfileImageAsync(int utilisateurId, CancellationToken cancellationToken)
    {
        if (!VerifierConfiguration())
        {
            return ConfigurationInvalide();
        }

        var utilisateurConnecte = await _serviceAuthentificationUtilisateur.ObtenirUtilisateurActifAsync(User, cancellationToken);

        if (utilisateurConnecte is null)
        {
            return ConnexionRequise();
        }

        if (utilisateurConnecte.UtilisateurId != utilisateurId)
        {
            return Forbid();
        }

        var utilisateur = await _contexte.Utilisateurs
            .AsNoTracking()
            .Where(element =>
                element.UtilisateurId == utilisateurId
                && element.DateSuppression == null)
            .Select(element => new
            {
                element.ImageProfilDonnees,
                element.ImageProfilTypeMime,
            })
            .SingleOrDefaultAsync(cancellationToken);

        if (utilisateur?.ImageProfilDonnees is not { Length: > 0 })
        {
            return NotFound(new { message = "Image de profil introuvable." });
        }

        Response.Headers.CacheControl = "private, max-age=604800";
        Response.Headers.XContentTypeOptions = "nosniff";
        return File(
            utilisateur.ImageProfilDonnees,
            utilisateur.ImageProfilTypeMime ?? "application/octet-stream");
    }

    [Authorize]
    [HttpDelete("moi")]
    public async Task<IActionResult> DeleteCurrentAsync(CancellationToken cancellationToken)
    {
        if (!VerifierConfiguration())
        {
            return ConfigurationInvalide();
        }

        var utilisateur = await _serviceAuthentificationUtilisateur.ObtenirUtilisateurActifAsync(User, cancellationToken);

        if (utilisateur is null)
        {
            return ConnexionRequise();
        }

        await _serviceCycleVieUtilisateur.SupprimerCompteAsync(utilisateur, cancellationToken);
        return NoContent();
    }

    private bool VerifierConfiguration() => _baseDeDonneesOptions.EstComplete();

    private ObjectResult ConfigurationInvalide()
    {
        return StatusCode(StatusCodes.Status503ServiceUnavailable, new
        {
            message = "La configuration de la base de données est incomplète."
        });
    }

    private UnauthorizedObjectResult ConnexionRequise()
    {
        return Unauthorized(new { message = "Connexion requise." });
    }

    private BadRequestObjectResult ImageProfilInvalide(string message)
    {
        return BadRequest(new
        {
            message,
            errors = new Dictionary<string, string[]>
            {
                ["ImageProfil"] = [message]
            }
        });
    }

    private static string? NettoyerValeurOptionnelle(string? valeur)
    {
        if (string.IsNullOrWhiteSpace(valeur))
        {
            return null;
        }

        return valeur.Trim();
    }

    private async Task AjouterErreursUniciteAsync(
        string email,
        string login,
        int? utilisateurIdExclu,
        CancellationToken cancellationToken)
    {
        var utilisateurExistant = await _contexte.Utilisateurs
            .AsNoTracking()
            .Where(utilisateur =>
                utilisateur.UtilisateurId != utilisateurIdExclu
                && (utilisateur.Email == email || utilisateur.Login == login))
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
            ModelState.AddModelError(nameof(ModifierUtilisateurDto.Email), "Un utilisateur avec cet e-mail existe déjà.");
        }

        if (utilisateurExistant.Login == login)
        {
            ModelState.AddModelError(nameof(ModifierUtilisateurDto.Login), "Un utilisateur avec ce login existe déjà.");
        }
    }

    private UtilisateurDto ConstruireProfil(Utilisateur utilisateur)
    {
        var imageProfilUrl = AssistantImageProfilUtilisateur.ConstruireUrlAffichage(Request, utilisateur);
        return UtilisateurDto.DepuisEntite(utilisateur, imageProfilUrl);
    }

    private UtilisateurConnecteDto ConstruireUtilisateurConnecte(Utilisateur utilisateur)
    {
        var imageProfilUrl = AssistantImageProfilUtilisateur.ConstruireUrlAffichage(Request, utilisateur);
        return UtilisateurConnecteDto.DepuisEntite(utilisateur, imageProfilUrl);
    }
}
