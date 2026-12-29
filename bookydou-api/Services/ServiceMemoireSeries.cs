using System.Text.Json;
using Bookydou.Api.Donnees;
using Bookydou.Api.Entites;
using Microsoft.EntityFrameworkCore;

namespace Bookydou.Api.Services;

// Garde en base les séries déjà trouvées : elles s'affichent tout de suite, même après un redémarrage,
// au lieu d'attendre des catalogues qui mettent parfois une minute à répondre.
public sealed class ServiceMemoireSeries(IServiceScopeFactory fabriquePortees, ILogger<ServiceMemoireSeries> journal)
{
    // À augmenter quand le regroupement des tomes change, pour ne pas resservir d'anciens résultats.
    private const string Version = "1";
    private const int LongueurMaximumCle = 200;
    private static readonly TimeSpan DureeValidite = TimeSpan.FromDays(30);
    private static readonly TimeSpan DureeValiditeSansResultat = TimeSpan.FromDays(7);

    internal async Task<SerieRetrouvee?> LireAsync(string cle, CancellationToken cancellationToken)
    {
        var cleComplete = ConstruireCle(cle);
        if (cleComplete is null)
        {
            return null;
        }

        try
        {
            using var portee = fabriquePortees.CreateScope();
            var contexte = portee.ServiceProvider.GetRequiredService<BookydouDbContext>();
            var serie = await contexte.SeriesMemorisees.AsNoTracking()
                .SingleOrDefaultAsync(element => element.Cle == cleComplete, cancellationToken);
            var resultat = serie is null ? null : JsonSerializer.Deserialize<ResultatSeries>(serie.Contenu);
            if (resultat is null)
            {
                return null;
            }

            var duree = resultat.Series.Count > 0 ? DureeValidite : DureeValiditeSansResultat;
            return new SerieRetrouvee(resultat, DateTime.UtcNow - serie!.DateMiseAJour > duree);
        }
        catch (Exception erreur) when (!cancellationToken.IsCancellationRequested)
        {
            // Cette mémoire n'est qu'un raccourci : sans elle, la recherche complète a lieu.
            journal.LogWarning(erreur, "Lecture d'une série mémorisée impossible.");
            return null;
        }
    }

    internal async Task EnregistrerAsync(string cle, ResultatSeries resultat, CancellationToken cancellationToken)
    {
        var cleComplete = ConstruireCle(cle);
        if (cleComplete is null)
        {
            return;
        }

        try
        {
            using var portee = fabriquePortees.CreateScope();
            var contexte = portee.ServiceProvider.GetRequiredService<BookydouDbContext>();
            var serie = await contexte.SeriesMemorisees.SingleOrDefaultAsync(element => element.Cle == cleComplete, cancellationToken);
            if (serie is null)
            {
                serie = new SerieMemorisee { Cle = cleComplete };
                contexte.SeriesMemorisees.Add(serie);
            }

            serie.Contenu = JsonSerializer.Serialize(resultat);
            serie.DateMiseAJour = DateTime.UtcNow;
            await contexte.SaveChangesAsync(cancellationToken);
        }
        catch (Exception erreur) when (!cancellationToken.IsCancellationRequested)
        {
            // Deux recherches simultanées de la même série enregistrent la même chose : la première suffit.
            journal.LogWarning(erreur, "Enregistrement d'une série impossible.");
        }
    }

    private static string? ConstruireCle(string cle) => cle.Length is 0 or > LongueurMaximumCle ? null : $"{Version}:{cle}";
}

internal sealed record SerieRetrouvee(ResultatSeries Resultat, bool EstAncienne);

internal sealed record ResultatSeries(IReadOnlyList<SerieRegroupee> Series, string? NomDevine, bool EstComplet);
