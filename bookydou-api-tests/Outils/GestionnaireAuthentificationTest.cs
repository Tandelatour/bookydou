using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Bookydou.Api.Tests.Outils;

// Remplace Firebase pendant les tests : l'utilisateur connecté est désigné par un en-tête HTTP.
// On obtient ainsi les mêmes revendications que celles ajoutées par Program.cs après validation du jeton.
public sealed class GestionnaireAuthentificationTest : AuthenticationHandler<AuthenticationSchemeOptions>
{
    public const string NomSchema = "Test";
    public const string EnTeteUtilisateur = "X-Utilisateur-Test";

    public GestionnaireAuthentificationTest(
        IOptionsMonitor<AuthenticationSchemeOptions> options,
        ILoggerFactory journalisation,
        UrlEncoder encodeur)
        : base(options, journalisation, encodeur)
    {
    }

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Request.Headers.TryGetValue(EnTeteUtilisateur, out var valeur) || !int.TryParse(valeur, out var utilisateurId))
        {
            return Task.FromResult(AuthenticateResult.NoResult());
        }

        var identite = new ClaimsIdentity(
            [
                new Claim("sub", JeuDeDonnees.FirebaseUid(utilisateurId)),
                new Claim(ClaimTypes.NameIdentifier, utilisateurId.ToString()),
            ],
            NomSchema);

        return Task.FromResult(AuthenticateResult.Success(
            new AuthenticationTicket(new ClaimsPrincipal(identite), NomSchema)));
    }
}
