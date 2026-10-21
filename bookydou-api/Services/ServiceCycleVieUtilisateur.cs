using Bookydou.Api.Donnees;
using Bookydou.Api.Entites;
using Microsoft.EntityFrameworkCore;

namespace Bookydou.Api.Services;

public sealed class ServiceCycleVieUtilisateur
{
    private readonly BookydouDbContext _contexte;
    private readonly ServiceGestionCollections _serviceGestionCollections;

    public ServiceCycleVieUtilisateur(
        BookydouDbContext contexte,
        ServiceGestionCollections serviceGestionCollections)
    {
        _contexte = contexte;
        _serviceGestionCollections = serviceGestionCollections;
    }

    public async Task SupprimerCompteAsync(Utilisateur utilisateur, CancellationToken cancellationToken)
    {
        var maintenant = DateTime.UtcNow;
        var collectionsPossedees = await _contexte.Collections
            .Where(collection => collection.UtilisateurId == utilisateur.UtilisateurId && collection.DateSuppression == null)
            .ToListAsync(cancellationToken);

        foreach (var collection in collectionsPossedees)
        {
            collection.DateSuppression = maintenant;
            collection.DateModification = maintenant;
        }

        var appartenances = await _contexte.CollectionMembres
            .Where(membre => membre.UtilisateurId == utilisateur.UtilisateurId)
            .ToListAsync(cancellationToken);
        _contexte.CollectionMembres.RemoveRange(appartenances);

        var lectures = await _contexte.LecturesCollectionLivres
            .Where(lecture => lecture.UtilisateurId == utilisateur.UtilisateurId)
            .ToListAsync(cancellationToken);
        _contexte.LecturesCollectionLivres.RemoveRange(lectures);

        var invitationsEnAttente = await _contexte.InvitationsCollections
            .Where(invitation => invitation.Statut == StatutInvitationCollection.EnAttente
                && (invitation.UtilisateurInviteurId == utilisateur.UtilisateurId
                    || invitation.UtilisateurInviteId == utilisateur.UtilisateurId))
            .ToListAsync(cancellationToken);
        foreach (var invitation in invitationsEnAttente)
        {
            invitation.Statut = StatutInvitationCollection.Annulee;
            invitation.DateTraitement = maintenant;
        }

        var comptesExternes = await _contexte.ComptesAuthentificationExterne
            .Where(compte => compte.UtilisateurId == utilisateur.UtilisateurId)
            .ToListAsync(cancellationToken);
        _contexte.ComptesAuthentificationExterne.RemoveRange(comptesExternes);

        ReinitialiserProfil(utilisateur, maintenant);
        utilisateur.CollectionParDefautId = null;
        utilisateur.CollectionParDefaut = null;
        utilisateur.DateSuppression = maintenant;
        await _contexte.SaveChangesAsync(cancellationToken);
    }

    public async Task ReactiverCompteAsync(
        Utilisateur utilisateur,
        string email,
        string login,
        CancellationToken cancellationToken)
    {
        await using var transaction = await _contexte.Database.BeginTransactionAsync(cancellationToken);
        var maintenant = DateTime.UtcNow;
        utilisateur.Email = email;
        utilisateur.Login = login;
        utilisateur.DateCreation = maintenant;
        utilisateur.DateModification = maintenant;
        utilisateur.DateSuppression = null;
        utilisateur.CollectionParDefautId = null;
        utilisateur.CollectionParDefaut = null;
        ReinitialiserProfil(utilisateur, maintenant);

        await _contexte.SaveChangesAsync(cancellationToken);
        await _serviceGestionCollections.InitialiserCollectionParDefautAsync(utilisateur, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }

    private static void ReinitialiserProfil(Utilisateur utilisateur, DateTime maintenant)
    {
        utilisateur.Nom = null;
        utilisateur.Prenom = null;
        utilisateur.ImageProfilUrl = null;
        utilisateur.ImageProfilDonnees = null;
        utilisateur.ImageProfilTypeMime = null;
        utilisateur.DateModification = maintenant;
    }
}
