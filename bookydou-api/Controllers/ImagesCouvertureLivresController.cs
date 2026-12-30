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
[Authorize]
[Route("api/livres")]
public sealed class ImagesCouvertureLivresController : ControllerBase
{
    private readonly BaseDeDonneesOptions _baseDeDonneesOptions;
    private readonly BookydouDbContext _contexte;
    private readonly ServiceFichesLivres _serviceFichesLivres;

    public ImagesCouvertureLivresController(
        BookydouDbContext contexte,
        IOptions<BaseDeDonneesOptions> baseDeDonneesOptions,
        ServiceFichesLivres serviceFichesLivres)
    {
        _contexte = contexte;
        _baseDeDonneesOptions = baseDeDonneesOptions.Value;
        _serviceFichesLivres = serviceFichesLivres;
    }

    [EnableRateLimiting(LimitationRequetes.EnvoiImage)]
    [HttpPost("{livreId:int}/image")]
    [RequestFormLimits(MultipartBodyLengthLimit = AssistantImageCouvertureLivre.TailleMaxOctets + ValidationImage.MargeFormulaireOctets)]
    [RequestSizeLimit(AssistantImageCouvertureLivre.TailleMaxOctets + ValidationImage.MargeFormulaireOctets)]
    public async Task<ActionResult<LivreDto>> TeleverserAsync(
        int livreId,
        [FromForm] IFormFile? image,
        CancellationToken cancellationToken)
    {
        if (!_baseDeDonneesOptions.EstComplete())
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new { message = "La configuration de la base de données est incomplète." });
        }

        var livre = await _contexte.Livres
            .Include(element => element.Edition)
            .SingleOrDefaultAsync(element => element.LivreId == livreId && element.DateSuppression == null, cancellationToken);

        if (livre is null)
        {
            return NotFound(new { message = "Livre introuvable." });
        }

        if (!await _serviceFichesLivres.PeutModifierAsync(livreId, User, cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = ServiceFichesLivres.MessageModificationRefusee });
        }

        if (image is null || image.Length == 0)
        {
            return BadRequest(new { message = "Ajoutez une image de couverture avant d'enregistrer." });
        }

        if (image.Length > AssistantImageCouvertureLivre.TailleMaxOctets)
        {
            return BadRequest(new { message = "L'image de couverture ne doit pas dépasser 5 Mo." });
        }

        if (!AssistantImageCouvertureLivre.EstTypeMimeAutorise(image.ContentType))
        {
            return BadRequest(new { message = "Utilisez une image JPG, PNG ou WebP." });
        }

        await using var fluxImage = image.OpenReadStream();
        using var memoire = new MemoryStream();
        await fluxImage.CopyToAsync(memoire, cancellationToken);

        var donnees = memoire.ToArray();
        var typeMime = ValidationImage.DetecterTypeMime(donnees);
        if (typeMime is null)
        {
            return BadRequest(new { message = "Utilisez une image JPG, PNG ou WebP." });
        }

        livre.ImageCouvertureDonnees = donnees;
        livre.ImageCouvertureTypeMime = typeMime;
        livre.DateModification = DateTime.UtcNow;
        livre.ImageUrl = ConstruireUrlImage(livre);

        await _contexte.SaveChangesAsync(cancellationToken);

        return Ok(await _serviceFichesLivres.ConstruireDtoAsync(livre, User, cancellationToken));
    }

    [HttpGet("{livreId:int}/image")]
    public async Task<IActionResult> RecupererAsync(int livreId, CancellationToken cancellationToken)
    {
        if (!_baseDeDonneesOptions.EstComplete())
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new { message = "La configuration de la base de données est incomplète." });
        }

        var image = await _contexte.Livres
            .AsNoTracking()
            .Where(element => element.LivreId == livreId && element.DateSuppression == null)
            .Select(element => new { element.ImageCouvertureDonnees, element.ImageCouvertureTypeMime })
            .SingleOrDefaultAsync(cancellationToken);

        if (image?.ImageCouvertureDonnees is not { Length: > 0 })
        {
            return NotFound(new { message = "Image de couverture introuvable." });
        }

        // L'adresse change à chaque nouvelle image (paramètre v) : le navigateur peut garder celle-ci.
        Response.Headers.CacheControl = "private, max-age=604800";
        Response.Headers.XContentTypeOptions = "nosniff";
        return File(image.ImageCouvertureDonnees, image.ImageCouvertureTypeMime ?? "application/octet-stream");
    }

    private string ConstruireUrlImage(Livre livre)
    {
        var version = (livre.DateModification ?? livre.DateCreation).Ticks;
        return $"{Request.Scheme}://{Request.Host}{Request.PathBase}/api/livres/{livre.LivreId}/image?v={version}";
    }
}

