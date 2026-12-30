using System.Runtime.CompilerServices;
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
    private const string Version = "2";
    private const string Prefixe = $"{Version}:";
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
            return serie is null ? null : Convertir(serie);
        }
        catch (Exception erreur) when (!cancellationToken.IsCancellationRequested)
        {
            // Cette mémoire n'est qu'un raccourci : sans elle, la recherche complète a lieu.
            journal.LogWarning(erreur, "Lecture d'une série mémorisée impossible.");
            return null;
        }
    }

    // Séries gardées en base parmi celles demandées, rangées par clé.
    internal async Task<IReadOnlyDictionary<string, SerieRetrouvee>> LirePlusieursAsync(
        IReadOnlyCollection<string> cles,
        CancellationToken cancellationToken)
    {
        var clesCompletes = cles.Select(ConstruireCle).OfType<string>().Distinct().ToList();
        using var portee = fabriquePortees.CreateScope();
        var contexte = portee.ServiceProvider.GetRequiredService<BookydouDbContext>();
        var series = await contexte.SeriesMemorisees.AsNoTracking()
            .Where(element => clesCompletes.Contains(element.Cle))
            .ToListAsync(cancellationToken);
        var retrouvees = new Dictionary<string, SerieRetrouvee>();
        foreach (var serie in series)
        {
            if (Convertir(serie) is { } retrouvee)
            {
                retrouvees[serie.Cle[Prefixe.Length..]] = retrouvee;
            }
        }

        return retrouvees;
    }

    // Lues une par une : ensemble, elles occuperaient beaucoup de mémoire.
    // Les séries voisines trouvées par la même recherche sont ignorées, leur liste de tomes pouvant être incomplète.
    internal async IAsyncEnumerable<(SerieRegroupee Serie, DateTime DateMiseAJour)> LireSeriesPrincipalesAsync(
        DateTime depuis,
        [EnumeratorCancellation] CancellationToken cancellationToken)
    {
        using var portee = fabriquePortees.CreateScope();
        var contexte = portee.ServiceProvider.GetRequiredService<BookydouDbContext>();
        var series = contexte.SeriesMemorisees.AsNoTracking()
            .Where(element => element.Cle.StartsWith(Prefixe) && element.DateMiseAJour >= depuis)
            .AsAsyncEnumerable();
        await foreach (var serie in series.WithCancellation(cancellationToken))
        {
            var cle = serie.Cle[Prefixe.Length..];
            if (Convertir(serie)?.Resultat.Series.FirstOrDefault(element => element.Cle == cle) is { } principale)
            {
                yield return (principale, serie.DateMiseAJour);
            }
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

    private SerieRetrouvee? Convertir(SerieMemorisee serie)
    {
        ResultatSeries? resultat;
        try
        {
            resultat = JsonSerializer.Deserialize<ResultatSeries>(serie.Contenu);
        }
        catch (JsonException erreur)
        {
            // Une fiche abîmée sera simplement cherchée de nouveau, sans priver des autres séries.
            journal.LogWarning(erreur, "Série mémorisée illisible.");
            return null;
        }

        if (resultat is null)
        {
            return null;
        }

        var duree = resultat.Series.Count > 0 ? DureeValidite : DureeValiditeSansResultat;
        return new SerieRetrouvee(resultat, DateTime.UtcNow - serie.DateMiseAJour > duree);
    }

    private static string? ConstruireCle(string cle) => cle.Length is 0 or > LongueurMaximumCle ? null : $"{Prefixe}{cle}";
}

internal sealed record SerieRetrouvee(ResultatSeries Resultat, bool EstAncienne);

internal sealed record ResultatSeries(IReadOnlyList<SerieRegroupee> Series, string? NomDevine, bool EstComplet);
