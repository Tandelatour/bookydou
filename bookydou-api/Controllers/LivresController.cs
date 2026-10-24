using Bookydou.Api.Configuration;
using Bookydou.Api.Donnees;
using Bookydou.Api.Dtos;
using Bookydou.Api.Entites;
using Bookydou.Api.Services;
using Bookydou.Api.Validations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Bookydou.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/livres")]
public sealed class LivresController : ControllerBase
{
    private readonly BaseDeDonneesOptions _baseDeDonneesOptions;
    private readonly BookydouDbContext _contexte;
    private readonly JournalRechercheLivres _journalRechercheLivres;
    private readonly ServiceRechercheLivresExterne _serviceRechercheLivresExterne;
    private readonly ServiceRechercheLivresLocale _serviceRechercheLivresLocale;

    public LivresController(
        BookydouDbContext contexte,
        IOptions<BaseDeDonneesOptions> baseDeDonneesOptions,
        JournalRechercheLivres journalRechercheLivres,
        ServiceRechercheLivresExterne serviceRechercheLivresExterne,
        ServiceRechercheLivresLocale serviceRechercheLivresLocale)
    {
        _contexte = contexte;
        _baseDeDonneesOptions = baseDeDonneesOptions.Value;
        _journalRechercheLivres = journalRechercheLivres;
        _serviceRechercheLivresExterne = serviceRechercheLivresExterne;
        _serviceRechercheLivresLocale = serviceRechercheLivresLocale;
    }

    [HttpGet("{livreId:int}")]
    public async Task<ActionResult<LivreDto>> GetByIdAsync(int livreId, CancellationToken cancellationToken)
    {
        if (!VerifierConfiguration())
        {
            return ConfigurationInvalide();
        }

        var livre = await _contexte.Livres
            .AsNoTracking()
            .Include(element => element.Edition)
            .SingleOrDefaultAsync(
                element => element.LivreId == livreId && element.DateSuppression == null,
                cancellationToken);

        if (livre is null)
        {
            return NotFound(new { message = "Livre introuvable." });
        }

        return Ok(LivreDto.DepuisEntite(livre));
    }

    [HttpPost]
    public async Task<ActionResult<LivreDto>> CreateAsync(
        [FromBody] CreerLivreDto demande,
        CancellationToken cancellationToken)
    {
        if (!VerifierConfiguration())
        {
            return ConfigurationInvalide();
        }

        var isbnNormalise = ValidationIsbn.NormaliserFacultatif(demande.Isbn);

        if (isbnNormalise is not null && !ValidationIsbn.EstValide(isbnNormalise))
        {
            ModelState.AddModelError(nameof(CreerLivreDto.Isbn), "Veuillez entrer un ISBN valide.");
            return ValidationProblem(ModelState);
        }

        if (isbnNormalise is not null
            && await _contexte.Livres.AnyAsync(livre => livre.Isbn == isbnNormalise, cancellationToken))
        {
            return Conflict(new { message = "Un livre avec cet ISBN existe déjà." });
        }

        var edition = await TrouverOuCreerEditionAsync(demande.EditionNom, cancellationToken);
        var livre = new Livre
        {
            Isbn = isbnNormalise,
            Titre = demande.Titre.Trim(),
            AuteurTexte = demande.AuteurTexte.Trim(),
            Description = demande.Description?.Trim(),
            Editeur = demande.Editeur?.Trim(),
            Edition = edition,
            Tome = demande.Tome?.Trim(),
            ImageUrl = demande.ImageUrl?.Trim(),
            DatePublication = demande.DatePublication,
            Note = demande.Note,
            DateCreation = DateTime.UtcNow,
            DateModification = DateTime.UtcNow,
        };

        _contexte.Livres.Add(livre);
        await _contexte.SaveChangesAsync(cancellationToken);

        return Created($"/livres/{livre.LivreId}", LivreDto.DepuisEntite(livre));
    }

    [HttpPatch("{livreId:int}")]
    public async Task<ActionResult<LivreDto>> UpdateAsync(
        int livreId,
        [FromBody] ModifierLivreDto demande,
        CancellationToken cancellationToken)
    {
        if (!VerifierConfiguration())
        {
            return ConfigurationInvalide();
        }

        var livre = await _contexte.Livres
            .Include(element => element.Edition)
            .SingleOrDefaultAsync(
                element => element.LivreId == livreId && element.DateSuppression == null,
                cancellationToken);

        if (livre is null)
        {
            return NotFound(new { message = "Livre introuvable." });
        }

        livre.Titre = demande.Titre.Trim();
        livre.AuteurTexte = demande.AuteurTexte.Trim();
        livre.Description = demande.Description?.Trim();
        livre.Editeur = demande.Editeur?.Trim();
        livre.Edition = await TrouverOuCreerEditionAsync(demande.EditionNom, cancellationToken);
        livre.Tome = demande.Tome?.Trim();
        livre.ImageUrl = demande.ImageUrl?.Trim();
        livre.DatePublication = demande.DatePublication;
        livre.Note = demande.Note;
        livre.DateModification = DateTime.UtcNow;

        await _contexte.SaveChangesAsync(cancellationToken);

        return Ok(LivreDto.DepuisEntite(livre));
    }

    [HttpPost("recherche")]
    [HttpPost("recherche-isbn")]
    public async Task<ActionResult<ResultatRechercheLivreDto>> RechercherAsync(
        [FromBody] RechercheLivreDto demande,
        CancellationToken cancellationToken)
    {
        if (!VerifierConfiguration())
        {
            return ConfigurationInvalide();
        }

        var terme = demande.Terme.Trim();
        var isbnNormalise = ValidationIsbn.Normaliser(terme);
        var estRechercheParIsbn = ValidationIsbn.EstValide(isbnNormalise);

        if (estRechercheParIsbn)
        {
            var livreExistant = await _contexte.Livres
                .AsNoTracking()
                .Include(livre => livre.Edition)
                .FirstOrDefaultAsync(
                    livre => livre.Isbn == isbnNormalise && livre.DateSuppression == null,
                    cancellationToken);

            if (livreExistant is not null)
            {
                await _journalRechercheLivres.EnregistrerAsync(
                    terme,
                    demande.EstAutocompletion,
                    estRechercheParIsbn,
                StatusCodes.Status200OK,
                new
                {
                    EstExistant = true,
                    Livre = LivreDto.DepuisEntite(livreExistant),
                });
                return Ok(new ResultatRechercheLivreDto(
                    true,
                    LivreDto.DepuisEntite(livreExistant),
                    null,
                    [],
                    "Le livre existe déjà."));
            }
        }

        ResultatRechercheLivresExternes resultatExterne;
        var suggestionsLocales = estRechercheParIsbn
            ? []
            : await _serviceRechercheLivresLocale.RechercherAsync(terme, cancellationToken);

        try
        {
            resultatExterne = await _serviceRechercheLivresExterne.RechercherSuggestionsAsync(
                terme,
                demande.EstAutocompletion,
                suggestionsLocales,
                cancellationToken);
        }
        catch (ErreurRechercheLivresExterneException erreur)
        {
            await _journalRechercheLivres.EnregistrerAsync(
                terme,
                demande.EstAutocompletion,
                estRechercheParIsbn,
                erreur.CodeStatutHttp,
                null,
                erreur.Message,
                erreur.Diagnostics);
            return StatusCode(erreur.CodeStatutHttp, new { message = erreur.Message });
        }

        var suggestions = resultatExterne.Suggestions;
        if (suggestions.Count == 0)
        {
            const string messageAucunResultat = "Aucun résultat n'a été trouvé pour cette recherche.";
            await _journalRechercheLivres.EnregistrerAsync(
                terme,
                demande.EstAutocompletion,
                estRechercheParIsbn,
                StatusCodes.Status404NotFound,
                null,
                messageAucunResultat,
                resultatExterne.Diagnostics);
            return NotFound(new { message = "Aucun résultat n'a été trouvé pour cette recherche." });
        }

        await _journalRechercheLivres.EnregistrerAsync(
            terme,
            demande.EstAutocompletion,
            estRechercheParIsbn,
            StatusCodes.Status200OK,
            new
            {
                EstExistant = false,
                Brouillon = resultatExterne.EstConfiant ? suggestions[0] : null,
                Suggestions = suggestions,
            },
            diagnostics: resultatExterne.Diagnostics);
        return Ok(new ResultatRechercheLivreDto(
            false,
            null,
            resultatExterne.EstConfiant ? suggestions[0] : null,
            suggestions,
            suggestions.Count > 1 ? "Plusieurs suggestions ont été trouvées." : null));
    }

    private bool VerifierConfiguration() => _baseDeDonneesOptions.EstComplete();

    private ObjectResult ConfigurationInvalide()
    {
        return StatusCode(StatusCodes.Status503ServiceUnavailable, new
        {
            message = "La configuration de la base de données est incomplète."
        });
    }

    private async Task<Edition?> TrouverOuCreerEditionAsync(string? nomEdition, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(nomEdition))
        {
            return null;
        }

        var nomNormalise = nomEdition.Trim();
        var edition = await _contexte.Editions.SingleOrDefaultAsync(
            element => element.Nom == nomNormalise,
            cancellationToken);

        if (edition is not null)
        {
            return edition;
        }

        edition = new Edition { Nom = nomNormalise };
        _contexte.Editions.Add(edition);

        return edition;
    }
}
