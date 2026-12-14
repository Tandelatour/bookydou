using Bookydou.Api.Configuration;
using Bookydou.Api.Donnees;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace Bookydou.Api.Controllers;

[ApiController]
[Route("api/health")]
public sealed class HealthController : ControllerBase
{
    private static readonly TimeSpan DelaiMaximalVerificationBase = TimeSpan.FromSeconds(5);

    private readonly BookydouDbContext _contexte;
    private readonly BaseDeDonneesOptions _baseDeDonneesOptions;
    private readonly IWebHostEnvironment _environnement;
    private readonly ILogger<HealthController> _journal;

    public HealthController(
        BookydouDbContext contexte,
        IOptions<BaseDeDonneesOptions> baseDeDonneesOptions,
        IWebHostEnvironment environnement,
        ILogger<HealthController> journal)
    {
        _contexte = contexte;
        _baseDeDonneesOptions = baseDeDonneesOptions.Value;
        _environnement = environnement;
        _journal = journal;
    }

    /// <summary>
    /// Vérifie seulement que l'API répond. Utilisé par le script de déploiement.
    /// </summary>
    [HttpGet]
    public IActionResult Get()
    {
        return Ok(new
        {
            status = "ok",
            service = "Bookydou API"
        });
    }

    /// <summary>
    /// Vérifie que l'API joint la base de données. Utilisé par la surveillance externe :
    /// répond 200 si la base est joignable, 503 sinon. La cause précise n'est renvoyée
    /// qu'en développement ; en production elle est écrite dans les journaux de l'API.
    /// </summary>
    [HttpGet("database")]
    public async Task<IActionResult> GetDatabaseHealthAsync(CancellationToken cancellationToken)
    {
        if (!_baseDeDonneesOptions.EstComplete())
        {
            _journal.LogError("Contrôle de santé : la configuration de la base de données est incomplète.");
            return RepondreIndisponible("configuration-manquante", detail: null);
        }

        using var annulation = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        annulation.CancelAfter(DelaiMaximalVerificationBase);

        try
        {
            var connexionDisponible = await _contexte.Database.CanConnectAsync(annulation.Token);

            if (!connexionDisponible)
            {
                _journal.LogError("Contrôle de santé : la base de données est injoignable.");
                return RepondreIndisponible("indisponible", detail: null);
            }

            return Ok(new { status = "ok" });
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            _journal.LogError(
                "Contrôle de santé : la base de données n'a pas répondu en {Delai} secondes.",
                DelaiMaximalVerificationBase.TotalSeconds);
            return RepondreIndisponible("delai-depasse", detail: null);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            _journal.LogError(exception, "Contrôle de santé : erreur de connexion à la base de données.");
            return RepondreIndisponible("erreur-connexion", exception.Message);
        }
    }

    private ObjectResult RepondreIndisponible(string statut, string? detail)
    {
        // En production, la réponse reste minimale : la cause précise est dans les journaux.
        object contenu = _environnement.IsDevelopment()
            ? new { status = statut, detail }
            : new { status = "indisponible" };

        return StatusCode(StatusCodes.Status503ServiceUnavailable, contenu);
    }
}
