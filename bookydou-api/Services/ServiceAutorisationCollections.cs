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
    private readonly ServiceFichesLivres _fichesLivres;

    public ServiceAutorisationCollections(
        BookydouDbContext contexte,
        ServiceAuthentificationUtilisateur authentification,
        ServiceFichesLivres fichesLivres)
    {
        _contexte = contexte;
        _authentification = authentification;
        _fichesLivres = fichesLivres;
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

    // Pour une modification : seules les entités utiles sont chargées et suivies, jamais les images des livres.
    public async Task<Collection?> ChargerAsync(int collectionId, ClaimsPrincipal utilisateur, CancellationToken cancellationToken)
    {
        var utilisateurId = ObtenirUtilisateurId(utilisateur);
        if (!utilisateurId.HasValue)
        {
            return null;
        }

        return await FiltrerAccessible(_contexte.Collections, collectionId, utilisateurId.Value)
            .AsSplitQuery()
            .Include(element => element.Utilisateur)
            .Include(element => element.Membres)
            .Include(element => element.CollectionLivres).ThenInclude(element => element.Lectures
                .Where(lecture => lecture.UtilisateurId == utilisateurId.Value))
            .SingleOrDefaultAsync(cancellationToken);
    }

    // Pour un affichage : la requête ne lit que les colonnes affichées. Les couvertures et photos de profil
    // stockées en base (plusieurs Mo chacune) ne transitent donc pas à chaque ouverture d'une collection.
    public async Task<CollectionDetailDto?> ChargerDetailAsync(int collectionId, ClaimsPrincipal utilisateur, CancellationToken cancellationToken)
    {
        var utilisateurId = ObtenirUtilisateurId(utilisateur);
        if (!utilisateurId.HasValue)
        {
            return null;
        }

        var estAdministrateur = _fichesLivres.EstAdministrateur(utilisateur);
        var presencesBloquantes = _fichesLivres.PresencesBloquantes(utilisateurId.Value);
        var collection = await FiltrerAccessible(_contexte.Collections.AsNoTracking(), collectionId, utilisateurId.Value)
            .AsSplitQuery()
            .Select(element => new
            {
                element.CollectionId,
                element.Nom,
                element.Description,
                element.DateCreation,
                element.DateModification,
                element.UtilisateurId,
                ProprietaireLogin = element.Utilisateur!.Login,
                CollectionParDefautProprietaire = element.Utilisateur!.CollectionParDefautId,
                Membres = element.Membres.Select(membre => new
                {
                    membre.UtilisateurId,
                    membre.Utilisateur.Login,
                    membre.Utilisateur.Prenom,
                    membre.Utilisateur.Nom,
                    membre.Role,
                }).ToList(),
                Livres = element.CollectionLivres.Select(collectionLivre => new CollectionLivreDto(
                    collectionLivre.LivreId,
                    collectionLivre.Livre.Isbn,
                    collectionLivre.Livre.Titre,
                    collectionLivre.Livre.AuteurTexte,
                    collectionLivre.Livre.Description,
                    collectionLivre.Livre.Editeur,
                    collectionLivre.Livre.Edition!.Nom,
                    collectionLivre.Livre.Tome,
                    collectionLivre.Livre.DatePublication,
                    collectionLivre.Livre.ImageUrl,
                    collectionLivre.Livre.Notes
                        .Where(note => note.UtilisateurId == utilisateurId.Value)
                        .Select(note => (int?)note.Note)
                        .FirstOrDefault(),
                    collectionLivre.Livre.Genres.OrderBy(genre => genre.Libelle).Select(genre => genre.Libelle).ToList(),
                    collectionLivre.Livre.DateCreation,
                    collectionLivre.DateCreation,
                    collectionLivre.Lectures
                        .Where(lecture => lecture.UtilisateurId == utilisateurId.Value)
                        .Select(lecture => lecture.DateModification)
                        .FirstOrDefault(),
                    collectionLivre.Lectures.Any(lecture => lecture.UtilisateurId == utilisateurId.Value && lecture.Lu),
                    estAdministrateur || !presencesBloquantes.Any(presence => presence.LivreId == collectionLivre.LivreId)))
                    .ToList(),
            })
            .SingleOrDefaultAsync(cancellationToken);
        if (collection is null)
        {
            return null;
        }

        var collectionParDefautId = await ObtenirCollectionParDefautIdAsync(utilisateur, cancellationToken)
            ?? collection.CollectionParDefautProprietaire;
        var estProprietaire = collection.UtilisateurId == utilisateurId.Value;
        var role = estProprietaire
            ? RoleMembreCollection.Gestion
            : collection.Membres.First(membre => membre.UtilisateurId == utilisateurId.Value).Role;

        return new CollectionDetailDto(
            collection.CollectionId,
            collection.Nom,
            collection.Description,
            collection.DateCreation,
            collection.DateModification,
            collectionParDefautId == collection.CollectionId,
            estProprietaire,
            collection.ProprietaireLogin,
            role.ToString(),
            collection.Membres
                .Select(membre => new CollectionMembreDto(
                    membre.UtilisateurId,
                    membre.Login,
                    membre.Prenom,
                    membre.Nom,
                    membre.Role.ToString(),
                    membre.UtilisateurId == collection.UtilisateurId))
                .ToList(),
            collection.Livres.OrderBy(livre => livre.Titre).ToList());
    }

    private static IQueryable<Collection> FiltrerAccessible(IQueryable<Collection> collections, int collectionId, int utilisateurId)
    {
        return collections.Where(element => element.CollectionId == collectionId
            && element.DateSuppression == null
            && (element.UtilisateurId == utilisateurId
                || element.Membres.Any(membre => membre.UtilisateurId == utilisateurId)));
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
