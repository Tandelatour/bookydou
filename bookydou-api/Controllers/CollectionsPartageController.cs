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
[Route("api/collections")]
public sealed class CollectionsPartageController : ControllerBase
{
    private readonly BookydouDbContext _contexte;
    private readonly BaseDeDonneesOptions _options;
    private readonly ServiceAutorisationCollections _autorisation;

    public CollectionsPartageController(
        BookydouDbContext contexte,
        IOptions<BaseDeDonneesOptions> options,
        ServiceAutorisationCollections autorisation)
    {
        _contexte = contexte;
        _options = options.Value;
        _autorisation = autorisation;
    }

    [HttpGet("invitations")]
    public async Task<ActionResult<IReadOnlyList<InvitationCollectionDto>>> ListerInvitationsAsync(CancellationToken cancellationToken)
    {
        if (!_options.EstComplete()) return StatusCode(503);
        var utilisateurId = _autorisation.ObtenirUtilisateurId(User);
        if (!utilisateurId.HasValue) return Unauthorized(new { message = "Connexion requise." });

        var invitations = await _contexte.InvitationsCollections
            .Include(element => element.Collection)
            .Include(element => element.UtilisateurInviteur)
            .Where(element => element.UtilisateurInviteId == utilisateurId.Value
                && element.Statut == StatutInvitationCollection.EnAttente
                && element.Collection.DateSuppression == null)
            .ToListAsync(cancellationToken);

        foreach (var invitation in invitations.Where(element => element.DateExpiration <= DateTime.UtcNow))
        {
            invitation.Statut = StatutInvitationCollection.Expiree;
            invitation.DateTraitement = DateTime.UtcNow;
        }
        await _contexte.SaveChangesAsync(cancellationToken);

        return Ok(invitations
            .Where(element => element.Statut == StatutInvitationCollection.EnAttente)
            .Select(InvitationCollectionDto.DepuisEntite)
            .ToList());
    }

    [EnableRateLimiting(LimitationRequetes.Invitation)]
    [HttpPost("{collectionId:int}/partage/invitations")]
    public async Task<ActionResult<InvitationCollectionDto>> InviterAsync(
        int collectionId,
        [FromBody] InviterUtilisateurCollectionDto demande,
        CancellationToken cancellationToken)
    {
        var utilisateurId = _autorisation.ObtenirUtilisateurId(User);
        if (!utilisateurId.HasValue) return Unauthorized(new { message = "Connexion requise." });
        if (!Enum.IsDefined(demande.Role) || !await EstGestionnaireAsync(collectionId, utilisateurId.Value, cancellationToken))
            return Forbid();

        var invite = await _contexte.Utilisateurs.SingleOrDefaultAsync(
            element => element.Login == demande.Login.Trim() && element.DateSuppression == null, cancellationToken);
        if (invite is null) return NotFound(new { message = "Utilisateur introuvable." });
        if (invite.UtilisateurId == utilisateurId.Value) return Conflict(new { message = "Vous ne pouvez pas vous inviter vous-même." });

        var collection = await _contexte.Collections.SingleOrDefaultAsync(
            element => element.CollectionId == collectionId && element.DateSuppression == null, cancellationToken);
        if (collection is null) return NotFound(new { message = "Collection introuvable." });

        var membre = await _contexte.CollectionMembres.FindAsync([collectionId, invite.UtilisateurId], cancellationToken);
        if (membre is not null) return Conflict(new { message = "Cet utilisateur est déjà membre de la collection." });

        var invitationExistante = await _contexte.InvitationsCollections.AnyAsync(element =>
            element.CollectionId == collectionId
            && element.UtilisateurInviteId == invite.UtilisateurId
            && element.Statut == StatutInvitationCollection.EnAttente
            && element.DateExpiration > DateTime.UtcNow, cancellationToken);
        if (invitationExistante) return Conflict(new { message = "Une invitation est déjà en attente pour cet utilisateur." });

        var invitation = new InvitationCollection
        {
            CollectionId = collectionId,
            UtilisateurInviteurId = utilisateurId.Value,
            UtilisateurInviteId = invite.UtilisateurId,
            Role = demande.Role,
            DateCreation = DateTime.UtcNow,
            DateExpiration = DateTime.UtcNow.AddDays(7),
        };
        _contexte.InvitationsCollections.Add(invitation);
        await _contexte.SaveChangesAsync(cancellationToken);

        await _contexte.Entry(invitation).Reference(element => element.Collection).LoadAsync(cancellationToken);
        await _contexte.Entry(invitation).Reference(element => element.UtilisateurInviteur).LoadAsync(cancellationToken);
        return Ok(InvitationCollectionDto.DepuisEntite(invitation));
    }

    [HttpGet("{collectionId:int}/partage/membres")]
    public async Task<ActionResult<IReadOnlyList<CollectionMembreDto>>> ListerMembresAsync(int collectionId, CancellationToken cancellationToken)
    {
        if (!await EstGestionnaireAsync(collectionId, cancellationToken)) return Forbid();
        var membres = await _contexte.CollectionMembres
            .Include(element => element.Utilisateur)
            .Include(element => element.Collection)
            .Where(element => element.CollectionId == collectionId)
            .ToListAsync(cancellationToken);
        return Ok(membres.Select(CollectionMembreDto.DepuisEntite).ToList());
    }

    [HttpGet("{collectionId:int}/partage/invitations")]
    public async Task<ActionResult<IReadOnlyList<InvitationCollectionGestionDto>>> ListerInvitationsEnvoyeesAsync(
        int collectionId,
        CancellationToken cancellationToken)
    {
        if (!await EstGestionnaireAsync(collectionId, cancellationToken)) return Forbid();

        var invitations = await _contexte.InvitationsCollections
            .Include(element => element.UtilisateurInvite)
            .Where(element => element.CollectionId == collectionId
                && element.Statut == StatutInvitationCollection.EnAttente
                && element.DateExpiration > DateTime.UtcNow)
            .OrderBy(element => element.DateCreation)
            .ToListAsync(cancellationToken);

        return Ok(invitations.Select(InvitationCollectionGestionDto.DepuisEntite).ToList());
    }

    [HttpDelete("{collectionId:int}/partage/invitations/{invitationId:int}")]
    public async Task<IActionResult> AnnulerInvitationAsync(int collectionId, int invitationId, CancellationToken cancellationToken)
    {
        if (!await EstGestionnaireAsync(collectionId, cancellationToken)) return Forbid();
        var invitation = await _contexte.InvitationsCollections.SingleOrDefaultAsync(element =>
            element.CollectionId == collectionId
            && element.InvitationCollectionId == invitationId
            && element.Statut == StatutInvitationCollection.EnAttente, cancellationToken);
        if (invitation is null) return NotFound(new { message = "Invitation introuvable." });
        invitation.Statut = StatutInvitationCollection.Annulee;
        invitation.DateTraitement = DateTime.UtcNow;
        await _contexte.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpPatch("{collectionId:int}/partage/membres/{utilisateurId:int}")]
    public async Task<ActionResult<CollectionMembreDto>> ModifierMembreAsync(
        int collectionId,
        int utilisateurId,
        [FromBody] ModifierMembreCollectionDto demande,
        CancellationToken cancellationToken)
    {
        if (!Enum.IsDefined(demande.Role) || !await EstGestionnaireAsync(collectionId, cancellationToken)) return Forbid();
        var membre = await _contexte.CollectionMembres
            .Include(element => element.Utilisateur)
            .Include(element => element.Collection)
            .SingleOrDefaultAsync(element => element.CollectionId == collectionId && element.UtilisateurId == utilisateurId, cancellationToken);
        if (membre is null) return NotFound(new { message = "Membre introuvable." });
        membre.Role = demande.Role;
        await _contexte.SaveChangesAsync(cancellationToken);
        return Ok(CollectionMembreDto.DepuisEntite(membre));
    }

    [HttpDelete("{collectionId:int}/partage/membres/{utilisateurId:int}")]
    public async Task<IActionResult> RetirerMembreAsync(int collectionId, int utilisateurId, CancellationToken cancellationToken)
    {
        if (!await EstGestionnaireAsync(collectionId, cancellationToken)) return Forbid();
        var membre = await _contexte.CollectionMembres.FindAsync([collectionId, utilisateurId], cancellationToken);
        if (membre is null) return NotFound(new { message = "Membre introuvable." });
        _contexte.CollectionMembres.Remove(membre);
        await _contexte.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpPost("invitations/{invitationId:int}/accepter")]
    public Task<IActionResult> AccepterInvitationAsync(int invitationId, CancellationToken cancellationToken) => TraiterInvitationAsync(invitationId, true, cancellationToken);

    [HttpPost("invitations/{invitationId:int}/refuser")]
    public Task<IActionResult> RefuserInvitationAsync(int invitationId, CancellationToken cancellationToken) => TraiterInvitationAsync(invitationId, false, cancellationToken);

    [HttpPost("{collectionId:int}/partage/quitter")]
    public async Task<IActionResult> QuitterAsync(int collectionId, CancellationToken cancellationToken)
    {
        var utilisateurId = _autorisation.ObtenirUtilisateurId(User);
        if (!utilisateurId.HasValue) return Unauthorized(new { message = "Connexion requise." });
        var membre = await _contexte.CollectionMembres.FindAsync([collectionId, utilisateurId.Value], cancellationToken);
        if (membre is null) return NotFound(new { message = "Vous n'êtes pas membre de cette collection." });
        _contexte.CollectionMembres.Remove(membre);
        await _contexte.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    private async Task<IActionResult> TraiterInvitationAsync(int invitationId, bool accepter, CancellationToken cancellationToken)
    {
        var utilisateurId = _autorisation.ObtenirUtilisateurId(User);
        if (!utilisateurId.HasValue) return Unauthorized(new { message = "Connexion requise." });
        var invitation = await _contexte.InvitationsCollections.SingleOrDefaultAsync(element =>
            element.InvitationCollectionId == invitationId
            && element.UtilisateurInviteId == utilisateurId.Value
            && element.Collection.DateSuppression == null, cancellationToken);
        if (invitation is null || invitation.Statut != StatutInvitationCollection.EnAttente) return NotFound(new { message = "Invitation introuvable." });
        if (invitation.DateExpiration <= DateTime.UtcNow)
        {
            invitation.Statut = StatutInvitationCollection.Expiree;
            invitation.DateTraitement = DateTime.UtcNow;
            await _contexte.SaveChangesAsync(cancellationToken);
            return Conflict(new { message = "Cette invitation a expiré." });
        }

        invitation.Statut = accepter ? StatutInvitationCollection.Acceptee : StatutInvitationCollection.Refusee;
        invitation.DateTraitement = DateTime.UtcNow;
        if (accepter)
        {
            _contexte.CollectionMembres.Add(new CollectionMembre
            {
                CollectionId = invitation.CollectionId,
                UtilisateurId = utilisateurId.Value,
                Role = invitation.Role,
                DateAjout = DateTime.UtcNow,
            });
        }
        await _contexte.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    private async Task<bool> EstGestionnaireAsync(int collectionId, CancellationToken cancellationToken)
    {
        return await EstGestionnaireAsync(collectionId, _autorisation.ObtenirUtilisateurId(User), cancellationToken);
    }

    private async Task<bool> EstGestionnaireAsync(int collectionId, int utilisateurId, CancellationToken cancellationToken)
    {
        return await EstGestionnaireAsync(collectionId, (int?)utilisateurId, cancellationToken);
    }

    private async Task<bool> EstGestionnaireAsync(int collectionId, int? utilisateurId, CancellationToken cancellationToken)
    {
        if (!utilisateurId.HasValue) return false;
        var role = await _autorisation.ObtenirRoleAsync(collectionId, User, cancellationToken);
        return role == RoleMembreCollection.Gestion;
    }
}
