using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Serialization;
using Bookydou.Api.Configuration;
using Microsoft.Extensions.Options;

namespace Bookydou.Api.Services;

public sealed class ServiceVerificationAntiRobot
{
    public const string EnTeteJeton = "X-Jeton-Anti-Robot";

    private const int LongueurMaxJeton = 2048;
    private const string AdresseVerification = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

    private readonly HttpClient _httpClient;
    private readonly ILogger<ServiceVerificationAntiRobot> _journal;
    private readonly AntiRobotOptions _options;

    public ServiceVerificationAntiRobot(
        HttpClient httpClient,
        IOptions<AntiRobotOptions> options,
        ILogger<ServiceVerificationAntiRobot> journal)
    {
        _httpClient = httpClient;
        _options = options.Value;
        _journal = journal;
    }

    public string? CleSite => _options.EstActif ? _options.CleSite : null;

    // Google contrôle déjà ses propres comptes : seule l'inscription par mot de passe est vérifiée.
    public async Task<bool> AutoriserCreationCompteAsync(
        ClaimsPrincipal utilisateur,
        string? jeton,
        CancellationToken cancellationToken)
    {
        if (!_options.EstActif || EstConnecteAvecGoogle(utilisateur))
        {
            return true;
        }

        if (string.IsNullOrWhiteSpace(jeton) || jeton.Length > LongueurMaxJeton)
        {
            return false;
        }

        try
        {
            using var contenu = new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["secret"] = _options.CleSecrete,
                ["response"] = jeton,
            });
            using var reponse = await _httpClient.PostAsync(AdresseVerification, contenu, cancellationToken);
            if ((int)reponse.StatusCode >= 500)
            {
                return AccepterFauteDeReponse(null);
            }

            var verification = await reponse.Content.ReadFromJsonAsync<ReponseVerification>(cancellationToken);
            if (verification is { Success: false })
            {
                _journal.LogWarning("Contrôle anti-robot refusé : {Codes}", string.Join(", ", verification.CodesErreur ?? []));
            }

            return verification?.Success ?? false;
        }
        catch (Exception erreur) when (
            erreur is HttpRequestException or JsonException
            || (erreur is OperationCanceledException && !cancellationToken.IsCancellationRequested))
        {
            return AccepterFauteDeReponse(erreur);
        }
    }

    // Une panne de Cloudflare ne doit pas fermer les inscriptions : les limites de débit restent actives.
    private bool AccepterFauteDeReponse(Exception? erreur)
    {
        _journal.LogWarning(erreur, "Contrôle anti-robot injoignable : inscription acceptée sans vérification.");
        return true;
    }

    private static bool EstConnecteAvecGoogle(ClaimsPrincipal utilisateur)
    {
        var informationsFirebase = utilisateur.FindFirstValue("firebase");
        if (string.IsNullOrWhiteSpace(informationsFirebase))
        {
            return false;
        }

        try
        {
            using var document = JsonDocument.Parse(informationsFirebase);
            return document.RootElement.TryGetProperty("sign_in_provider", out var fournisseur)
                && fournisseur.ValueKind == JsonValueKind.String
                && fournisseur.GetString() == "google.com";
        }
        catch (JsonException)
        {
            return false;
        }
    }

    private sealed record ReponseVerification(
        bool Success,
        [property: JsonPropertyName("error-codes")] string[]? CodesErreur);
}
