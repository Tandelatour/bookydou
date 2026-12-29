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
[Authorize]
[Route("api/utilisateurs")]
public sealed class UtilisateursSuggestionsController : ControllerBase
{
    private readonly BaseDeDonneesOptions _options;
    private readonly BookydouDbContext _contexte;
    private readonly ServiceAutorisationCollections _autorisation;

    public UtilisateursSuggestionsController(
        IOptions<BaseDeDonneesOptions> options,
        BookydouDbContext contexte,
        ServiceAutorisationCollections autorisation)
    {
        _options = options.Value;
        _contexte = contexte;
        _autorisation = autorisation;
    }

    [EnableRateLimiting(LimitationRequetes.SuggestionUtilisateurs)]
    [HttpGet("suggestions")]
    public async Task<ActionResult<IReadOnlyList<UtilisateurSuggestionDto>>> RechercherAsync(
        [FromQuery] string? prefixe,
        [FromQuery] int collectionId,
        CancellationToken cancellationToken)
    {
        if (!_options.EstComplete())
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable);
        }

        var utilisateurConnecteId = _autorisation.ObtenirUtilisateurId(User);
        if (!utilisateurConnecteId.HasValue)
        {
            return Unauthorized(new { message = "Connexion requise." });
        }

        var role = await _autorisation.ObtenirRoleAsync(collectionId, User, cancellationToken);
        if (role != RoleMembreCollection.Gestion)
        {
            return Forbid();
        }

        var prefixeNormalise = prefixe?.Trim() ?? string.Empty;
        if (prefixeNormalise.Length < 2)
        {
            return Ok(Array.Empty<UtilisateurSuggestionDto>());
        }

        var dateActuelle = DateTime.UtcNow;
        var suggestions = await _contexte.Utilisateurs
            .AsNoTracking()
            .Where(utilisateur =>
                utilisateur.UtilisateurId != utilisateurConnecteId.Value
                && utilisateur.DateSuppression == null
                && utilisateur.Login.StartsWith(prefixeNormalise))
            .OrderBy(utilisateur => utilisateur.Login)
            .Take(10)
            .Select(utilisateur => new UtilisateurSuggestionDto(
                utilisateur.UtilisateurId,
                utilisateur.Login,
                _contexte.CollectionMembres.Any(membre =>
                    membre.CollectionId == collectionId
                    && membre.UtilisateurId == utilisateur.UtilisateurId),
                _contexte.InvitationsCollections.Any(invitation =>
                    invitation.CollectionId == collectionId
                    && invitation.UtilisateurInviteId == utilisateur.UtilisateurId
                    && invitation.Statut == StatutInvitationCollection.EnAttente
                    && invitation.DateExpiration > dateActuelle)))
            .ToListAsync(cancellationToken);

        return Ok(suggestions);
    }
}
