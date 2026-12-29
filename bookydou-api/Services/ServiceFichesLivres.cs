using System.Security.Claims;
using Bookydou.Api.Configuration;
using Bookydou.Api.Donnees;
using Bookydou.Api.Dtos;
using Bookydou.Api.Entites;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Bookydou.Api.Services;

// Une fiche livre est partagée par toutes les bibliothèques qui contiennent le livre.
// Ce service décide qui peut la modifier et gère ce qui reste propre à chacun : sa note.
public sealed class ServiceFichesLivres
{
    public const string MessageModificationRefusee =
        "Cette fiche est aussi utilisée par d'autres personnes : vous ne pouvez pas la modifier.";

    private readonly AdministrationOptions _administrationOptions;
    private readonly ServiceAuthentificationUtilisateur _authentification;
    private readonly BookydouDbContext _contexte;

    public ServiceFichesLivres(
        BookydouDbContext contexte,
        ServiceAuthentificationUtilisateur authentification,
        IOptions<AdministrationOptions> administrationOptions)
    {
        _contexte = contexte;
        _authentification = authentification;
        _administrationOptions = administrationOptions.Value;
    }

    public bool EstAdministrateur(ClaimsPrincipal utilisateur) =>
        _administrationOptions.EstAdministrateur(_authentification.ObtenirFirebaseUid(utilisateur));

    // Présences du livre dans des collections actives où l'utilisateur n'a pas le droit d'enrichir :
    // une seule suffit à lui interdire de modifier la fiche.
    public IQueryable<CollectionLivre> PresencesBloquantes(int utilisateurId) =>
        _contexte.CollectionLivres.Where(presence =>
            presence.Collection.DateSuppression == null
            && presence.Collection.UtilisateurId != utilisateurId
            && !presence.Collection.Membres.Any(membre =>
                membre.UtilisateurId == utilisateurId
                && (membre.Role == RoleMembreCollection.Enrichissement || membre.Role == RoleMembreCollection.Gestion)));

    public async Task<bool> PeutModifierAsync(int livreId, ClaimsPrincipal utilisateur, CancellationToken cancellationToken)
    {
        if (EstAdministrateur(utilisateur))
        {
            return true;
        }

        var utilisateurId = _authentification.ObtenirUtilisateurConnecteId(utilisateur);
        return utilisateurId.HasValue
            && !await PresencesBloquantes(utilisateurId.Value).AnyAsync(presence => presence.LivreId == livreId, cancellationToken);
    }

    public async Task<LivreDto> ConstruireDtoAsync(Livre livre, ClaimsPrincipal utilisateur, CancellationToken cancellationToken)
    {
        var utilisateurId = _authentification.ObtenirUtilisateurConnecteId(utilisateur);
        var note = await _contexte.NotesLivres
            .Where(element => element.LivreId == livre.LivreId && element.UtilisateurId == utilisateurId)
            .Select(element => (int?)element.Note)
            .SingleOrDefaultAsync(cancellationToken);

        return LivreDto.DepuisEntite(livre, note, await PeutModifierAsync(livre.LivreId, utilisateur, cancellationToken));
    }

    public async Task NoterAsync(int livreId, int utilisateurId, int? note, CancellationToken cancellationToken)
    {
        await PreparerNoteAsync(livreId, utilisateurId, note, cancellationToken);
        try
        {
            await _contexte.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            // Deux appuis rapprochés sur les étoiles peuvent créer ou effacer la même note en même temps :
            // on relit alors l'état enregistré et on applique la dernière demande.
            _contexte.ChangeTracker.Clear();
            await PreparerNoteAsync(livreId, utilisateurId, note, cancellationToken);
            await _contexte.SaveChangesAsync(cancellationToken);
        }
    }

    // La note saisie en ajoutant un livre est celle de la personne qui l'ajoute.
    // L'appelant enregistre le tout en une seule fois.
    public async Task PreparerNoteAjoutAsync(Livre livre, int utilisateurId, int? note, CancellationToken cancellationToken)
    {
        if (!note.HasValue)
        {
            return;
        }

        if (livre.LivreId > 0)
        {
            await PreparerNoteAsync(livre.LivreId, utilisateurId, note, cancellationToken);
            return;
        }

        _contexte.NotesLivres.Add(new NoteLivre { Livre = livre, UtilisateurId = utilisateurId, Note = note.Value });
    }

    private async Task PreparerNoteAsync(int livreId, int utilisateurId, int? note, CancellationToken cancellationToken)
    {
        var noteExistante = await _contexte.NotesLivres.SingleOrDefaultAsync(
            element => element.LivreId == livreId && element.UtilisateurId == utilisateurId,
            cancellationToken);

        if (!note.HasValue)
        {
            if (noteExistante is not null)
            {
                _contexte.NotesLivres.Remove(noteExistante);
            }

            return;
        }

        if (noteExistante is null)
        {
            noteExistante = new NoteLivre { LivreId = livreId, UtilisateurId = utilisateurId };
            _contexte.NotesLivres.Add(noteExistante);
        }

        noteExistante.Note = note.Value;
        noteExistante.DateModification = DateTime.UtcNow;
    }
}
