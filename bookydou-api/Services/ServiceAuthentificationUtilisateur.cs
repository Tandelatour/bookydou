using System.Security.Claims;
using Bookydou.Api.Donnees;
using Bookydou.Api.Dtos;
using Bookydou.Api.Entites;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Bookydou.Api.Services;

public sealed class ServiceAuthentificationUtilisateur
{
    private static readonly TimeSpan DureeSessionCourte = TimeSpan.FromMinutes(30);
    private static readonly TimeSpan DureeSessionLongue = TimeSpan.FromDays(30);

    private readonly BookydouDbContext _contexte;
    private readonly IPasswordHasher<Utilisateur> _passwordHasher;

    public ServiceAuthentificationUtilisateur(
        BookydouDbContext contexte,
        IPasswordHasher<Utilisateur> passwordHasher)
    {
        _contexte = contexte;
        _passwordHasher = passwordHasher;
    }

    public async Task<Utilisateur?> AuthentifierAsync(
        string loginOuEmail,
        string motDePasse,
        CancellationToken cancellationToken)
    {
        var loginOuEmailNormalise = loginOuEmail.Trim();

        var utilisateur = await _contexte.Utilisateurs
            .AsNoTracking()
            .Where(element =>
                element.DateSuppression == null
                && (element.Login == loginOuEmailNormalise || element.Email == loginOuEmailNormalise))
            .SingleOrDefaultAsync(cancellationToken);

        if (utilisateur is null)
        {
            return null;
        }

        var resultatVerification = _passwordHasher.VerifyHashedPassword(
            utilisateur,
            utilisateur.MotDePasseHash,
            motDePasse);

        return resultatVerification == PasswordVerificationResult.Failed
            ? null
            : utilisateur;
    }

    public async Task ConnecterAsync(
        HttpContext contexteHttp,
        Utilisateur utilisateur,
        bool seSouvenirDeMoi = false)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, utilisateur.UtilisateurId.ToString()),
            new(ClaimTypes.Name, utilisateur.Login),
            new(ClaimTypes.Email, utilisateur.Email),
        };

        var identite = new ClaimsIdentity(
            claims,
            CookieAuthenticationDefaults.AuthenticationScheme);

        var principal = new ClaimsPrincipal(identite);

        var proprietesAuthentification = new AuthenticationProperties
        {
            AllowRefresh = true,
            ExpiresUtc = DateTimeOffset.UtcNow.Add(
                seSouvenirDeMoi ? DureeSessionLongue : DureeSessionCourte),
            IsPersistent = seSouvenirDeMoi,
        };

        await contexteHttp.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            principal,
            proprietesAuthentification);
    }

    public async Task DeconnecterAsync(HttpContext contexteHttp)
    {
        await contexteHttp.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
    }

    public UtilisateurConnecteDto? ObtenirUtilisateurConnecte(ClaimsPrincipal principal)
    {
        var utilisateurId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        var login = principal.FindFirstValue(ClaimTypes.Name);
        var email = principal.FindFirstValue(ClaimTypes.Email);

        if (!int.TryParse(utilisateurId, out var utilisateurIdConverti))
        {
            return null;
        }

        if (string.IsNullOrWhiteSpace(login) || string.IsNullOrWhiteSpace(email))
        {
            return null;
        }

        return new UtilisateurConnecteDto(
            utilisateurIdConverti,
            email,
            login,
            null);
    }

    public int? ObtenirUtilisateurConnecteId(ClaimsPrincipal principal)
    {
        var utilisateurId = principal.FindFirstValue(ClaimTypes.NameIdentifier);

        return int.TryParse(utilisateurId, out var utilisateurIdConverti)
            ? utilisateurIdConverti
            : null;
    }

    public async Task<Utilisateur?> ObtenirUtilisateurActifAsync(
        ClaimsPrincipal principal,
        CancellationToken cancellationToken)
    {
        var utilisateurId = ObtenirUtilisateurConnecteId(principal);

        if (!utilisateurId.HasValue)
        {
            return null;
        }

        return await _contexte.Utilisateurs
            .SingleOrDefaultAsync(
                utilisateur =>
                    utilisateur.UtilisateurId == utilisateurId.Value
                    && utilisateur.DateSuppression == null,
                cancellationToken);
    }
}
