using System.Security.Claims;
using Bookydou.Api.Donnees;
using Bookydou.Api.Entites;
using Microsoft.EntityFrameworkCore;

namespace Bookydou.Api.Services;

public sealed class ServiceAuthentificationUtilisateur
{
    private readonly BookydouDbContext _contexte;

    public ServiceAuthentificationUtilisateur(BookydouDbContext contexte)
    {
        _contexte = contexte;
    }

    public string? ObtenirFirebaseUid(ClaimsPrincipal principal) => principal.FindFirstValue("sub");

    public int? ObtenirUtilisateurConnecteId(ClaimsPrincipal principal)
    {
        var valeur = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(valeur, out var utilisateurId) ? utilisateurId : null;
    }

    public async Task<Utilisateur?> ObtenirUtilisateurActifAsync(
        ClaimsPrincipal principal,
        CancellationToken cancellationToken)
    {
        var utilisateurId = ObtenirUtilisateurConnecteId(principal);
        return utilisateurId.HasValue
            ? await _contexte.Utilisateurs.SingleOrDefaultAsync(element => element.UtilisateurId == utilisateurId && element.DateSuppression == null, cancellationToken)
            : null;
    }

    public Task<Utilisateur?> ObtenirUtilisateurActifParFirebaseUidAsync(
        string firebaseUid,
        CancellationToken cancellationToken)
    {
        return _contexte.Utilisateurs.SingleOrDefaultAsync(
            utilisateur => utilisateur.FirebaseUid == firebaseUid && utilisateur.DateSuppression == null,
            cancellationToken);
    }

    public Task<Utilisateur?> ObtenirUtilisateurParFirebaseUidAsync(
        string firebaseUid,
        CancellationToken cancellationToken)
    {
        return _contexte.Utilisateurs.SingleOrDefaultAsync(
            utilisateur => utilisateur.FirebaseUid == firebaseUid,
            cancellationToken);
    }
}
