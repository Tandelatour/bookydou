using System.Globalization;
using System.Net;
using System.Net.Sockets;
using System.Security.Claims;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;

namespace Bookydou.Api.Configuration;

// Freine les robots et les abus. Chaque limite autorise une rafale, puis se recharge peu à peu :
// un usage normal, même rapide, ne doit jamais l'atteindre.
public static class LimitationRequetes
{
    public const string CreationCompte = "CreationCompte";
    public const string RechercheLivres = "RechercheLivres";
    public const string RechercheSeries = "RechercheSeries";
    public const string EnvoiImage = "EnvoiImage";
    public const string Invitation = "Invitation";
    public const string SuggestionUtilisateurs = "SuggestionUtilisateurs";
    public const string InstallationPwa = "InstallationPwa";

    // Sans adresse publique connue, tous les visiteurs partagent le même compteur : il est élargi d'autant.
    private const int FacteurAdresseInconnue = 20;
    private const string MessageLimiteAtteinte = "Trop de demandes en peu de temps. Patientez un peu, puis réessayez.";

    private static readonly TimeSpan UneMinute = TimeSpan.FromMinutes(1);

    public static IServiceCollection AjouterLimitationRequetes(this IServiceCollection services) =>
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = RepondreLimiteAtteinteAsync;

            // Une collection affichée charge beaucoup de couvertures d'un coup : la limite générale reste très large.
            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(contexte =>
                ObtenirUtilisateurId(contexte) is null
                    ? LimiterParAdresse(contexte, rafale: 300, recharge: 120, UneMinute)
                    : LimiterParCompte(contexte, rafale: 2000, recharge: 1000, UneMinute));

            // Une connexion Google passe aussi par cette limite, et un même réseau peut réunir plusieurs personnes.
            options.AddPolicy(CreationCompte, contexte =>
                LimiterParAdresse(contexte, rafale: 30, recharge: 1, TimeSpan.FromMinutes(2)));
            options.AddPolicy(InstallationPwa, contexte =>
                LimiterParAdresse(contexte, rafale: 30, recharge: 1, TimeSpan.FromMinutes(2)));

            options.AddPolicy(RechercheLivres, contexte =>
                LimiterParCompte(contexte, rafale: 60, recharge: 15, UneMinute));
            // Une seule recherche de série se relance jusqu'à neuf fois, et chaque tome glissé relit la liste.
            options.AddPolicy(RechercheSeries, contexte =>
                LimiterParCompte(contexte, rafale: 200, recharge: 60, UneMinute));
            options.AddPolicy(EnvoiImage, contexte =>
                LimiterParCompte(contexte, rafale: 30, recharge: 10, UneMinute));
            options.AddPolicy(Invitation, contexte =>
                LimiterParCompte(contexte, rafale: 30, recharge: 2, UneMinute));
            // Les logins sont proposés pendant la frappe.
            options.AddPolicy(SuggestionUtilisateurs, contexte =>
                LimiterParCompte(contexte, rafale: 100, recharge: 30, UneMinute));
        });

    // Un identifiant Firebase sans compte Bookydou est compté par adresse : en créer plusieurs ne contourne pas les limites.
    private static RateLimitPartition<string> LimiterParCompte(HttpContext contexte, int rafale, int recharge, TimeSpan periode) =>
        ObtenirUtilisateurId(contexte) is { } utilisateurId
            ? CreerPartition($"compte:{utilisateurId}", rafale, recharge, periode)
            : LimiterParAdresse(contexte, rafale, recharge, periode);

    private static RateLimitPartition<string> LimiterParAdresse(HttpContext contexte, int rafale, int recharge, TimeSpan periode) =>
        ObtenirCleAdressePublique(contexte.Connection.RemoteIpAddress) is { } adresse
            ? CreerPartition($"adresse:{adresse}", rafale, recharge, periode)
            : CreerPartition("adresse:inconnue", rafale * FacteurAdresseInconnue, recharge * FacteurAdresseInconnue, periode);

    private static RateLimitPartition<string> CreerPartition(string cle, int rafale, int recharge, TimeSpan periode) =>
        RateLimitPartition.GetTokenBucketLimiter(cle, _ => new TokenBucketRateLimiterOptions
        {
            TokenLimit = rafale,
            TokensPerPeriod = recharge,
            ReplenishmentPeriod = periode,
            QueueLimit = 0,
        });

    private static string? ObtenirUtilisateurId(HttpContext contexte) =>
        contexte.User.FindFirstValue(ClaimTypes.NameIdentifier);

    private static string? ObtenirCleAdressePublique(IPAddress? adresse)
    {
        if (adresse is null)
        {
            return null;
        }

        if (adresse.IsIPv4MappedToIPv6)
        {
            adresse = adresse.MapToIPv4();
        }

        if (IPAddress.IsLoopback(adresse))
        {
            return null;
        }

        var octets = adresse.GetAddressBytes();
        if (adresse.AddressFamily == AddressFamily.InterNetwork)
        {
            var estPrivee = octets[0] == 10
                || (octets[0] == 172 && octets[1] is >= 16 and <= 31)
                || (octets[0] == 192 && octets[1] == 168);
            return estPrivee ? null : adresse.ToString();
        }

        // Un abonné IPv6 dispose de tout un bloc /64 : c'est le bloc qui est compté.
        return adresse.IsIPv6UniqueLocal || adresse.IsIPv6LinkLocal ? null : Convert.ToHexString(octets, 0, 8);
    }

    private static async ValueTask RepondreLimiteAtteinteAsync(OnRejectedContext contexte, CancellationToken cancellationToken)
    {
        var attente = contexte.Lease.TryGetMetadata(MetadataName.RetryAfter, out var delai) ? delai : UneMinute;
        var secondes = Math.Max(1, (int)Math.Ceiling(attente.TotalSeconds));
        contexte.HttpContext.Response.Headers.RetryAfter = secondes.ToString(CultureInfo.InvariantCulture);
        await contexte.HttpContext.Response.WriteAsJsonAsync(new { message = MessageLimiteAtteinte }, cancellationToken);
    }
}
