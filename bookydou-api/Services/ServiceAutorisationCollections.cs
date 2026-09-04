using Bookydou.Api.Donnees;
using Bookydou.Api.Dtos;
using Bookydou.Api.Entites;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace Bookydou.Api.Services;

public sealed class ServiceAutorisationCollections
{
    private readonly BookydouDbContext _contexte;
    private readonly ServiceAuthentificationUtilisateur _authentification;

    public ServiceAutorisationCollections(BookydouDbContext contexte, ServiceAuthentificationUtilisateur authentification)
    {
        _contexte = contexte;
        _authentification = authentification;
    }

    public int? ObtenirUtilisateurId(ClaimsPrincipal utilisateur) => _authentification.ObtenirUtilisateurConnecteId(utilisateur);

    public async Task<int?> ObtenirCollectionParDefautIdAsync(ClaimsPrincipal utilisateur, CancellationToken cancellationToken)
    {
        var utilisateurId = ObtenirUtilisateurId(utilisateur);
        return utilisateurId.HasValue
            ? await _contexte.Utilisateurs.Where(element => element.UtilisateurId == utilisateurId.Value).Select(element => element.CollectionParDefautId).SingleOrDefaultAsync(cancellationToken)
            : null;
    }

    public async Task<RoleMembreCollection?> ObtenirRoleAsync(int collectionId, ClaimsPrincipal utilisateur, CancellationToken cancellationToken)
    {
        var utilisateurId = ObtenirUtilisateurId(utilisateur);
        if (!utilisateurId.HasValue)
        {
            return null;
        }

        return await _contexte.Collections
            .AsNoTracking()
            .Where(element => element.CollectionId == collectionId && element.DateSuppression == null)
            .Select(element => element.UtilisateurId == utilisateurId.Value
                ? (RoleMembreCollection?)RoleMembreCollection.Gestion
                : element.Membres
                    .Where(membre => membre.UtilisateurId == utilisateurId.Value)
                    .Select(membre => (RoleMembreCollection?)membre.Role)
                    .FirstOrDefault())
            .SingleOrDefaultAsync(cancellationToken);
    }

    public async Task<Collection?> ChargerAsync(int collectionId, ClaimsPrincipal utilisateur, CancellationToken cancellationToken, bool suivi = false)
    {
        var utilisateurId = ObtenirUtilisateurId(utilisateur);
        if (!utilisateurId.HasValue)
        {
            return null;
        }

        var requete = suivi ? _contexte.Collections.AsQueryable() : _contexte.Collections.AsNoTracking();
        return await requete
            .AsSplitQuery()
            .Include(element => element.Utilisateur)
            .Include(element => element.Membres).ThenInclude(element => element.Utilisateur)
            .Include(element => element.CollectionLivres).ThenInclude(element => element.Lectures
                .Where(lecture => lecture.UtilisateurId == utilisateurId.Value))
            .Include(element => element.CollectionLivres).ThenInclude(element => element.Livre).ThenInclude(livre => livre.Edition)
            .Include(element => element.CollectionLivres).ThenInclude(element => element.Livre).ThenInclude(livre => livre.Genres)
            .SingleOrDefaultAsync(element => element.CollectionId == collectionId
                && element.DateSuppression == null
                && (element.UtilisateurId == utilisateurId.Value
                    || element.Membres.Any(membre => membre.UtilisateurId == utilisateurId.Value)), cancellationToken);
    }

    public async Task<IReadOnlyList<CollectionDto>> ListerAccessiblesAsync(
        int utilisateurId,
        int? collectionParDefautId,
        CancellationToken cancellationToken)
    {
        var resumes = await _contexte.Collections
            .AsNoTracking()
            .Where(element => element.DateSuppression == null
                && (element.UtilisateurId == utilisateurId || element.Membres.Any(membre => membre.UtilisateurId == utilisateurId)))
            .OrderBy(element => element.Nom)
            .Select(element => new ResumeCollectionAccessible(
                element.CollectionId,
                element.Nom,
                element.Description,
                element.DateCreation,
                element.DateModification,
                element.UtilisateurId,
                element.Utilisateur!.Login,
                element.Membres
                    .Where(membre => membre.UtilisateurId == utilisateurId)
                    .Select(membre => (RoleMembreCollection?)membre.Role)
                    .FirstOrDefault(),
                element.CollectionLivres.Count(),
                element.CollectionLivres.Count(collectionLivre => collectionLivre.Lectures.Any(lecture =>
                    lecture.UtilisateurId == utilisateurId && lecture.Lu))))
            .ToListAsync(cancellationToken);

        return resumes.Select(resume => new CollectionDto(
            resume.CollectionId,
            resume.Nom,
            resume.Description,
            resume.DateCreation,
            resume.DateModification,
            resume.CollectionId == collectionParDefautId,
            resume.UtilisateurId == utilisateurId,
            resume.ProprietaireLogin,
            resume.UtilisateurId == utilisateurId
                ? nameof(RoleMembreCollection.Gestion)
                : resume.Role?.ToString() ?? nameof(RoleMembreCollection.Lecture),
            resume.NombreLivres,
            resume.NombreLivresLus)).ToList();
    }

    private sealed record ResumeCollectionAccessible(
        int CollectionId,
        string Nom,
        string? Description,
        DateTime DateCreation,
        DateTime? DateModification,
        int UtilisateurId,
        string ProprietaireLogin,
        RoleMembreCollection? Role,
        int NombreLivres,
        int NombreLivresLus);

    public static bool PeutEnrichir(RoleMembreCollection role) => role is RoleMembreCollection.Enrichissement or RoleMembreCollection.Gestion;
}
