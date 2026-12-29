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

        var notes = await _contexte.NotesLivres
            .Where(note => note.UtilisateurId == utilisateur.UtilisateurId)
            .ToListAsync(cancellationToken);
        _contexte.NotesLivres.RemoveRange(notes);

        var tickets = await _contexte.Tickets
            .Where(ticket => ticket.UtilisateurId == utilisateur.UtilisateurId)
            .ToListAsync(cancellationToken);
        _contexte.Tickets.RemoveRange(tickets);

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
        LibererIdentifiants(utilisateur);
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

    // Les comptes supprimés avant cette règle gardaient leur e-mail et leur login, ce qui empêchait
    // la même personne de se réinscrire : ils sont libérés au moment où quelqu'un les redemande.
    public async Task LibererIdentifiantsComptesSupprimesAsync(
        string email,
        string login,
        int? utilisateurIdExclu,
        CancellationToken cancellationToken)
    {
        var comptesSupprimes = await _contexte.Utilisateurs
            .Where(element => element.DateSuppression != null
                && element.UtilisateurId != utilisateurIdExclu
                && (element.Email == email || element.Login == login))
            .ToListAsync(cancellationToken);
        if (comptesSupprimes.Count == 0)
        {
            return;
        }

        comptesSupprimes.ForEach(LibererIdentifiants);
        await _contexte.SaveChangesAsync(cancellationToken);
    }

    private static void LibererIdentifiants(Utilisateur utilisateur)
    {
        // « .invalid » est un domaine réservé : aucune adresse réelle ne peut y correspondre.
        utilisateur.Email = $"compte-supprime-{utilisateur.UtilisateurId}@bookydou.invalid";
        utilisateur.Login = $"compte-supprime-{utilisateur.UtilisateurId}";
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
