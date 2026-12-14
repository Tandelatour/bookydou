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
[Authorize]
[Route("api/collections")]
public sealed class CollectionsController : ControllerBase
{
    private readonly BaseDeDonneesOptions _baseDeDonneesOptions;
    private readonly BookydouDbContext _contexte;
    private readonly ServiceAuthentificationUtilisateur _serviceAuthentificationUtilisateur;
    private readonly ServiceAutorisationCollections _serviceAutorisationCollections;

    public CollectionsController(
        BookydouDbContext contexte,
        IOptions<BaseDeDonneesOptions> baseDeDonneesOptions,
        ServiceAuthentificationUtilisateur serviceAuthentificationUtilisateur,
        ServiceAutorisationCollections serviceAutorisationCollections)
    {
        _contexte = contexte;
        _baseDeDonneesOptions = baseDeDonneesOptions.Value;
        _serviceAuthentificationUtilisateur = serviceAuthentificationUtilisateur;
        _serviceAutorisationCollections = serviceAutorisationCollections;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<CollectionDto>>> GetAllAsync(CancellationToken cancellationToken)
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

        var collections = await _serviceAutorisationCollections.ListerAccessiblesAsync(
            utilisateur.UtilisateurId,
            utilisateur.CollectionParDefautId,
            cancellationToken);

        return Ok(collections);
    }

    [HttpGet("defaut")]
    public async Task<ActionResult<CollectionDetailDto>> GetDefaultAsync(CancellationToken cancellationToken)
    {
        if (!VerifierConfiguration())
        {
            return ConfigurationInvalide();
        }

        var utilisateur = await _serviceAuthentificationUtilisateur.ObtenirUtilisateurActifAsync(User, cancellationToken);

        if (utilisateur is null || !utilisateur.CollectionParDefautId.HasValue)
        {
            return NotFound(new { message = "Collection par défaut introuvable." });
        }

        var collection = await ChargerCollectionUtilisateurAsync(
            utilisateur.CollectionParDefautId.Value,
            cancellationToken);

        return collection is null
            ? NotFound(new { message = "Collection par défaut introuvable." })
            : Ok(CollectionDetailDto.DepuisEntite(collection, utilisateur.UtilisateurId));
    }

    [HttpGet("{collectionId:int}")]
    public async Task<ActionResult<CollectionDetailDto>> GetByIdAsync(
        int collectionId,
        CancellationToken cancellationToken)
    {
        if (!VerifierConfiguration())
        {
            return ConfigurationInvalide();
        }

        var collection = await ChargerCollectionUtilisateurAsync(collectionId, cancellationToken);

        if (collection is null)
        {
            return NotFound(new { message = "Collection introuvable." });
        }

        return Ok(CollectionDetailDto.DepuisEntite(collection, _serviceAutorisationCollections.ObtenirUtilisateurId(User)!.Value, await _serviceAutorisationCollections.ObtenirCollectionParDefautIdAsync(User, cancellationToken)));
    }

    [HttpPost]
    public async Task<ActionResult<CollectionDto>> CreateAsync(
        [FromBody] CreerCollectionDto demande,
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

        var collection = new Collection
        {
            Nom = demande.Nom.Trim(),
            Description = demande.Description?.Trim(),
            UtilisateurId = utilisateur.UtilisateurId,
            DateCreation = DateTime.UtcNow,
            DateModification = DateTime.UtcNow,
        };

        _contexte.Collections.Add(collection);
        await _contexte.SaveChangesAsync(cancellationToken);

        return Created($"/collections/{collection.CollectionId}", CollectionDto.DepuisEntite(collection, utilisateur.UtilisateurId));
    }

    [HttpPatch("{collectionId:int}")]
    public async Task<ActionResult<CollectionDto>> UpdateAsync(
        int collectionId,
        [FromBody] ModifierCollectionDto demande,
        CancellationToken cancellationToken)
    {
        if (!VerifierConfiguration())
        {
            return ConfigurationInvalide();
        }

        var collection = await ChargerCollectionUtilisateurAsync(collectionId, cancellationToken, suivi: true);

        if (collection is null)
        {
            return NotFound(new { message = "Collection introuvable." });
        }

        if (await _serviceAutorisationCollections.ObtenirRoleAsync(collectionId, User, cancellationToken) != RoleMembreCollection.Gestion)
        {
            return Forbid();
        }

        collection.Nom = demande.Nom.Trim();
        collection.Description = demande.Description?.Trim();
        collection.DateModification = DateTime.UtcNow;

        await _contexte.SaveChangesAsync(cancellationToken);

        return Ok(CollectionDto.DepuisEntite(collection, _serviceAutorisationCollections.ObtenirUtilisateurId(User)!.Value));
    }

    [HttpPut("{collectionId:int}/defaut")]
    public async Task<ActionResult<CollectionDto>> SetDefaultAsync(
        int collectionId,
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

        var collection = await ChargerCollectionUtilisateurAsync(collectionId, cancellationToken, suivi: true);

        if (collection is null)
        {
            return NotFound(new { message = "Collection introuvable." });
        }

        if (_serviceAutorisationCollections.ObtenirUtilisateurId(User) != collection.UtilisateurId)
        {
            return Forbid();
        }

        utilisateur.CollectionParDefautId = collection.CollectionId;
        utilisateur.CollectionParDefaut = collection;
        await _contexte.SaveChangesAsync(cancellationToken);

        return Ok(CollectionDto.DepuisEntite(collection, utilisateur.UtilisateurId));
    }

    [HttpDelete("{collectionId:int}")]
    public async Task<IActionResult> DeleteAsync(int collectionId, CancellationToken cancellationToken)
    {
        if (!VerifierConfiguration())
        {
            return ConfigurationInvalide();
        }

        var collection = await ChargerCollectionUtilisateurAsync(collectionId, cancellationToken, suivi: true);

        if (collection is null)
        {
            return NotFound(new { message = "Collection introuvable." });
        }

        var role = await _serviceAutorisationCollections.ObtenirRoleAsync(collectionId, User, cancellationToken);
        if (role != RoleMembreCollection.Gestion)
        {
            return Forbid();
        }

        if (EstCollectionParDefaut(collection))
        {
            return Conflict(new { message = "Définissez d’abord une autre collection par défaut." });
        }

        collection.DateSuppression = DateTime.UtcNow;
        collection.DateModification = DateTime.UtcNow;

        await _contexte.SaveChangesAsync(cancellationToken);

        return NoContent();
    }

    [HttpPost("{collectionId:int}/livres")]
    public async Task<ActionResult<CollectionDetailDto>> AjouterLivreAsync(
        int collectionId,
        [FromBody] AjouterLivreDansCollectionDto demande,
        CancellationToken cancellationToken)
    {
        if (!VerifierConfiguration())
        {
            return ConfigurationInvalide();
        }

        var collection = await ChargerCollectionUtilisateurAsync(collectionId, cancellationToken, suivi: true);

        if (collection is null)
        {
            return NotFound(new { message = "Collection introuvable." });
        }

        var role = await _serviceAutorisationCollections.ObtenirRoleAsync(collectionId, User, cancellationToken);
        if (!role.HasValue || !ServiceAutorisationCollections.PeutEnrichir(role.Value))
        {
            return Forbid();
        }

        var livre = await _contexte.Livres
            .SingleOrDefaultAsync(
                element => element.LivreId == demande.LivreId && element.DateSuppression == null,
                cancellationToken);

        if (livre is null)
        {
            return NotFound(new { message = "Livre introuvable." });
        }

        var doublon = await _contexte.CollectionLivres.AnyAsync(
            element => element.CollectionId == collection.CollectionId && element.LivreId == livre.LivreId,
            cancellationToken);

        if (doublon)
        {
            return Conflict(new { message = "Ce livre est déjà présent dans la collection." });
        }

        _contexte.CollectionLivres.Add(new CollectionLivre
        {
            CollectionId = collection.CollectionId,
            LivreId = livre.LivreId,
            DateCreation = DateTime.UtcNow,
        });

        _contexte.LecturesCollectionLivres.Add(new LectureCollectionLivre
        {
            CollectionId = collection.CollectionId,
            LivreId = livre.LivreId,
            UtilisateurId = _serviceAutorisationCollections.ObtenirUtilisateurId(User)!.Value,
        });

        await _contexte.SaveChangesAsync(cancellationToken);

        var collectionRechargee = await ChargerCollectionUtilisateurAsync(collectionId, cancellationToken);

        return Ok(CollectionDetailDto.DepuisEntite(collectionRechargee!, _serviceAutorisationCollections.ObtenirUtilisateurId(User)!.Value, await _serviceAutorisationCollections.ObtenirCollectionParDefautIdAsync(User, cancellationToken)));
    }

    [HttpPatch("{collectionId:int}/livres/{livreId:int}/lecture")]
    public async Task<ActionResult<CollectionDetailDto>> MettreAJourLectureAsync(
        int collectionId,
        int livreId,
        [FromBody] MettreAJourLectureCollectionDto demande,
        CancellationToken cancellationToken)
    {
        if (!VerifierConfiguration())
        {
            return ConfigurationInvalide();
        }

        var role = await _serviceAutorisationCollections.ObtenirRoleAsync(collectionId, User, cancellationToken);
        var elementCollection = await _contexte.CollectionLivres
            .Include(element => element.Lectures)
            .SingleOrDefaultAsync(element => element.CollectionId == collectionId && element.LivreId == livreId, cancellationToken);

        // Le statut de lecture est personnel : tout membre, même en lecture seule, peut le changer pour lui-même.
        if (elementCollection is null || !role.HasValue)
        {
            return NotFound(new { message = "Livre de collection introuvable." });
        }

        var utilisateurId = _serviceAutorisationCollections.ObtenirUtilisateurId(User)!.Value;
        var lecture = elementCollection.Lectures.FirstOrDefault(element => element.UtilisateurId == utilisateurId);
        if (lecture is null)
        {
            lecture = new LectureCollectionLivre { CollectionId = collectionId, LivreId = livreId, UtilisateurId = utilisateurId };
            _contexte.LecturesCollectionLivres.Add(lecture);
        }
        lecture.Lu = demande.Lu;
        lecture.DateModification = DateTime.UtcNow;

        await _contexte.SaveChangesAsync(cancellationToken);

        var collection = await ChargerCollectionUtilisateurAsync(collectionId, cancellationToken);

        return Ok(CollectionDetailDto.DepuisEntite(collection!, _serviceAutorisationCollections.ObtenirUtilisateurId(User)!.Value, await _serviceAutorisationCollections.ObtenirCollectionParDefautIdAsync(User, cancellationToken)));
    }

    [HttpPost("{collectionId:int}/lecture/tout-lu")]
    public async Task<ActionResult<CollectionDetailDto>> MarquerToutCommeLuAsync(
        int collectionId,
        CancellationToken cancellationToken)
    {
        if (!VerifierConfiguration())
        {
            return ConfigurationInvalide();
        }

        var collection = await ChargerCollectionUtilisateurAsync(collectionId, cancellationToken, suivi: true);

        if (collection is null)
        {
            return NotFound(new { message = "Collection introuvable." });
        }

        foreach (var element in collection.CollectionLivres)
        {
            var utilisateurId = _serviceAutorisationCollections.ObtenirUtilisateurId(User)!.Value;
            var lecture = element.Lectures.FirstOrDefault(element => element.UtilisateurId == utilisateurId);
            if (lecture is null)
            {
                lecture = new LectureCollectionLivre { CollectionId = collectionId, LivreId = element.LivreId, UtilisateurId = utilisateurId };
                _contexte.LecturesCollectionLivres.Add(lecture);
            }
            lecture.Lu = true;
            lecture.DateModification = DateTime.UtcNow;
        }

        await _contexte.SaveChangesAsync(cancellationToken);

        var collectionRechargee = await ChargerCollectionUtilisateurAsync(collectionId, cancellationToken);

        return Ok(CollectionDetailDto.DepuisEntite(collectionRechargee!, _serviceAutorisationCollections.ObtenirUtilisateurId(User)!.Value, await _serviceAutorisationCollections.ObtenirCollectionParDefautIdAsync(User, cancellationToken)));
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

    private bool EstCollectionUtilisateur(Collection collection)
    {
        var utilisateurId = _serviceAuthentificationUtilisateur.ObtenirUtilisateurConnecteId(User);
        return utilisateurId.HasValue && collection.UtilisateurId == utilisateurId.Value;
    }

    private Task<Collection?> ChargerCollectionUtilisateurAsync(
        int collectionId,
        CancellationToken cancellationToken,
        bool suivi = false)
    {
        return _serviceAutorisationCollections.ChargerAsync(collectionId, User, cancellationToken, suivi);
    }

    private bool EstCollectionParDefaut(Collection collection)
    {
        return collection.Utilisateur?.CollectionParDefautId == collection.CollectionId;
    }
}
