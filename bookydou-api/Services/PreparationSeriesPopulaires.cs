namespace Bookydou.Api.Services;

// Cherche d'avance les séries les plus courantes, une par une et lentement pour ménager les catalogues gratuits.
// Une série déjà en mémoire n'est pas redemandée : après le premier passage, il ne reste que le rafraîchissement mensuel.
public sealed class PreparationSeriesPopulaires(
    IServiceScopeFactory fabriquePortees,
    ServiceMemoireSeries memoireSeries,
    ILogger<PreparationSeriesPopulaires> journal) : BackgroundService
{
    private static readonly TimeSpan DelaiDemarrage = TimeSpan.FromMinutes(2);
    private static readonly TimeSpan PauseEntreSeries = TimeSpan.FromMinutes(3);
    private static readonly TimeSpan PauseEntreEssais = TimeSpan.FromSeconds(30);
    private static readonly TimeSpan PauseEntrePassages = TimeSpan.FromDays(1);
    private const int NombreMaximumEssais = 4;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await Task.Delay(DelaiDemarrage, stoppingToken);
        while (!stoppingToken.IsCancellationRequested)
        {
            foreach (var nom in CatalogueSeriesConnues.Noms)
            {
                var serie = await memoireSeries.LireAsync(AssistantTitreSerie.ConstruireCle(nom), stoppingToken);
                if (serie is null or { EstAncienne: true })
                {
                    await PreparerAsync(nom, stoppingToken);
                    await Task.Delay(PauseEntreSeries, stoppingToken);
                }
            }

            await Task.Delay(PauseEntrePassages, stoppingToken);
        }
    }

    // Un catalogue lent finit de répondre entre deux essais : ce qui est déjà reçu n'est pas redemandé.
    private async Task PreparerAsync(string nom, CancellationToken cancellationToken)
    {
        try
        {
            for (var essai = 0; essai < NombreMaximumEssais; essai++)
            {
                using var portee = fabriquePortees.CreateScope();
                if (await portee.ServiceProvider.GetRequiredService<ServiceRechercheSeries>().PreparerAsync(nom, cancellationToken))
                {
                    return;
                }

                await Task.Delay(PauseEntreEssais, cancellationToken);
            }
        }
        catch (Exception erreur) when (!cancellationToken.IsCancellationRequested)
        {
            journal.LogWarning(erreur, "Préparation de la série {Serie} impossible.", nom);
        }
    }
}
