using Bookydou.Api.Donnees;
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

        var collection = await _contexte.Collections
            .AsNoTracking()
            .Include(element => element.Membres)
            .SingleOrDefaultAsync(element => element.CollectionId == collectionId && element.DateSuppression == null, cancellationToken);

        if (collection is null)
        {
            return null;
        }

        return collection.UtilisateurId == utilisateurId.Value
            ? RoleMembreCollection.Gestion
            : collection.Membres.FirstOrDefault(membre => membre.UtilisateurId == utilisateurId.Value)?.Role;
    }

    public async Task<Collection?> ChargerAsync(int collectionId, ClaimsPrincipal utilisateur, CancellationToken cancellationToken, bool suivi = false)
    {
        var role = await ObtenirRoleAsync(collectionId, utilisateur, cancellationToken);
        if (!role.HasValue)
        {
            return null;
        }

        var requete = suivi ? _contexte.Collections.AsQueryable() : _contexte.Collections.AsNoTracking();
        return await requete
            .AsSplitQuery()
            .Include(element => element.Utilisateur)
            .Include(element => element.Membres)
            .Include(element => element.CollectionLivres).ThenInclude(element => element.Lectures)
            .Include(element => element.CollectionLivres).ThenInclude(element => element.Livre).ThenInclude(livre => livre.Edition)
            .Include(element => element.CollectionLivres).ThenInclude(element => element.Livre).ThenInclude(livre => livre.Genres)
            .SingleOrDefaultAsync(element => element.CollectionId == collectionId && element.DateSuppression == null, cancellationToken);
    }

    public async Task<IReadOnlyList<Collection>> ListerAccessiblesAsync(int utilisateurId, CancellationToken cancellationToken)
    {
        return await _contexte.Collections
            .AsNoTracking()
            .AsSplitQuery()
            .Include(element => element.Utilisateur)
            .Include(element => element.Membres)
            .Include(element => element.CollectionLivres).ThenInclude(element => element.Lectures)
            .Where(element => element.DateSuppression == null
                && (element.UtilisateurId == utilisateurId || element.Membres.Any(membre => membre.UtilisateurId == utilisateurId)))
            .OrderBy(element => element.Nom)
            .ToListAsync(cancellationToken);
    }

    public static bool PeutEnrichir(RoleMembreCollection role) => role is RoleMembreCollection.Enrichissement or RoleMembreCollection.Gestion;
}
