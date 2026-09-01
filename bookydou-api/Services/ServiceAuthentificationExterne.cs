using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Bookydou.Api.Donnees;
using Bookydou.Api.Entites;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Bookydou.Api.Services;

public sealed class ServiceAuthentificationExterne
{
    public const string ErreurCompteExterneInvalide = "compte-externe-invalide";
    public const string ErreurEmailDejaUtilise = "email-deja-utilise";

    private readonly BookydouDbContext _contexte;
    private readonly IPasswordHasher<Utilisateur> _passwordHasher;
    private readonly ServiceGestionCollections _serviceGestionCollections;

    public ServiceAuthentificationExterne(
        BookydouDbContext contexte,
        IPasswordHasher<Utilisateur> passwordHasher,
        ServiceGestionCollections serviceGestionCollections)
    {
        _contexte = contexte;
        _passwordHasher = passwordHasher;
        _serviceGestionCollections = serviceGestionCollections;
    }

    public async Task<ResultatAuthentificationExterne> ConnecterOuCreerAsync(
        string fournisseur,
        ClaimsPrincipal principalExterne,
        CancellationToken cancellationToken)
    {
        var identifiantFournisseur = principalExterne.FindFirstValue(ClaimTypes.NameIdentifier);
        var email = ObtenirEmail(principalExterne);

        if (string.IsNullOrWhiteSpace(identifiantFournisseur) || string.IsNullOrWhiteSpace(email))
        {
            return ResultatAuthentificationExterne.Echec(ErreurCompteExterneInvalide);
        }

        var compteExistant = await _contexte.ComptesAuthentificationExterne
            .Include(compte => compte.Utilisateur)
            .SingleOrDefaultAsync(
                compte =>
                    compte.Fournisseur == fournisseur
                    && compte.IdentifiantFournisseur == identifiantFournisseur,
                cancellationToken);

        if (compteExistant is not null && compteExistant.Utilisateur.DateSuppression == null)
        {
            compteExistant.Email = email;
            compteExistant.DateModification = DateTime.UtcNow;
            await _contexte.SaveChangesAsync(cancellationToken);

            return ResultatAuthentificationExterne.Reussite(compteExistant.Utilisateur);
        }

        if (compteExistant is not null)
        {
            return ResultatAuthentificationExterne.Echec(ErreurEmailDejaUtilise);
        }

        var emailNormalise = email.Trim();
        var utilisateurParEmail = await _contexte.Utilisateurs
            .SingleOrDefaultAsync(
                utilisateur => utilisateur.Email == emailNormalise,
                cancellationToken);

        if (utilisateurParEmail is not null)
        {
            if (utilisateurParEmail.DateSuppression is not null)
            {
                return ResultatAuthentificationExterne.Echec(ErreurEmailDejaUtilise);
            }

            _contexte.ComptesAuthentificationExterne.Add(new CompteAuthentificationExterne
            {
                UtilisateurId = utilisateurParEmail.UtilisateurId,
                Fournisseur = fournisseur,
                IdentifiantFournisseur = identifiantFournisseur,
                Email = emailNormalise,
                DateCreation = DateTime.UtcNow,
            });

            await _contexte.SaveChangesAsync(cancellationToken);

            return ResultatAuthentificationExterne.Reussite(utilisateurParEmail);
        }

        await using var transaction = await _contexte.Database.BeginTransactionAsync(cancellationToken);

        var utilisateur = await CreerUtilisateurAsync(principalExterne, emailNormalise, cancellationToken);
        await _serviceGestionCollections.InitialiserCollectionParDefautAsync(utilisateur, cancellationToken);

        _contexte.ComptesAuthentificationExterne.Add(new CompteAuthentificationExterne
        {
            UtilisateurId = utilisateur.UtilisateurId,
            Fournisseur = fournisseur,
            IdentifiantFournisseur = identifiantFournisseur,
            Email = emailNormalise,
            DateCreation = DateTime.UtcNow,
        });

        await _contexte.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return ResultatAuthentificationExterne.Reussite(utilisateur);
    }

    private async Task<Utilisateur> CreerUtilisateurAsync(
        ClaimsPrincipal principalExterne,
        string email,
        CancellationToken cancellationToken)
    {
        var utilisateur = new Utilisateur
        {
            Email = email,
            Login = await GenererLoginUniqueAsync(email, cancellationToken),
            Nom = principalExterne.FindFirstValue(ClaimTypes.Surname),
            Prenom = principalExterne.FindFirstValue(ClaimTypes.GivenName),
            DateCreation = DateTime.UtcNow,
        };

        utilisateur.MotDePasseHash = _passwordHasher.HashPassword(
            utilisateur,
            Convert.ToBase64String(RandomNumberGenerator.GetBytes(48)));

        _contexte.Utilisateurs.Add(utilisateur);
        await _contexte.SaveChangesAsync(cancellationToken);

        return utilisateur;
    }

    private async Task<string> GenererLoginUniqueAsync(string email, CancellationToken cancellationToken)
    {
        var baseLogin = NettoyerLogin(email.Split('@')[0]);

        for (var index = 0; index < 1000; index++)
        {
            var login = index == 0
                ? baseLogin
                : LimiterLogin($"{baseLogin}{index}");

            var existe = await _contexte.Utilisateurs
                .AnyAsync(utilisateur => utilisateur.Login == login, cancellationToken);

            if (!existe)
            {
                return login;
            }
        }

        return $"lecteur{Guid.NewGuid():N}"[..50];
    }

    private static string ObtenirEmail(ClaimsPrincipal principalExterne)
    {
        return principalExterne.FindFirstValue(ClaimTypes.Email)
            ?? principalExterne.FindFirstValue("email")
            ?? principalExterne.FindFirstValue("preferred_username")
            ?? string.Empty;
    }

    private static string NettoyerLogin(string valeur)
    {
        var constructeur = new StringBuilder();

        foreach (var caractere in valeur.Trim().ToLowerInvariant())
        {
            if (char.IsLetterOrDigit(caractere) || caractere is '.' or '-')
            {
                constructeur.Append(caractere);
            }
        }

        var login = constructeur.ToString().Trim('.', '-');

        if (login.Length < 3)
        {
            login = "lecteur";
        }

        return LimiterLogin(login);
    }

    private static string LimiterLogin(string login)
    {
        return login.Length <= 50
            ? login
            : login[..50].Trim('.', '-');
    }
}
