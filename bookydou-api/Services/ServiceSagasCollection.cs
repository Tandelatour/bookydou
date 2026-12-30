using System.Security.Claims;
using Bookydou.Api.Donnees;
using Bookydou.Api.Dtos;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Bookydou.Api.Services;

// Présente une collection par saga. Seules les séries déjà gardées en base sont lues : aucun catalogue n'est
// interrogé ici. Le client demande ensuite, une par une, la recherche des sagas encore à vérifier.
public sealed class ServiceSagasCollection(
    BookydouDbContext contexte,
    IMemoryCache memoire,
    ServiceIndexTomes indexTomes,
    ServiceMemoireSeries memoireSeries,
    ServiceAutorisationCollections autorisationCollections)
{
    // Renvoie null quand la collection n'existe pas ou n'est pas accessible.
    public async Task<SagasCollectionDto?> ListerAsync(int collectionId, ClaimsPrincipal utilisateur, CancellationToken cancellationToken)
    {
        if (await autorisationCollections.ObtenirRoleAsync(collectionId, utilisateur, cancellationToken) is null)
        {
            return null;
        }

        var livres = await contexte.CollectionLivres
            .AsNoTracking()
            .Where(element => element.CollectionId == collectionId)
            .Select(element => new LivreARanger(
                element.LivreId,
                element.Livre.Isbn,
                element.Livre.Titre,
                element.Livre.Tome,
                element.Livre.AuteurTexte))
            .ToListAsync(cancellationToken);
        var groupes = await indexTomes.UtiliserAsync(index => AssistantSagasCollection.Regrouper(livres, index), cancellationToken);
        groupes = CompleterAvecSeriesPartielles(groupes, livres);
        var series = await memoireSeries.LirePlusieursAsync(
            groupes.SelectMany(groupe => AssistantSagasCollection.ConstruireClesPossibles(groupe.Cle)).ToList(),
            cancellationToken);
        var sagas = groupes
            .Select(groupe => Comparer(groupe, series))
            .OrderBy(saga => saga.Nom, StringComparer.CurrentCultureIgnoreCase)
            .ToList();

        var livresRanges = sagas.SelectMany(saga => saga.Livres).Select(livre => livre.LivreId).ToHashSet();
        return new SagasCollectionDto(
            sagas,
            livres.Select(livre => livre.LivreId).Where(livreId => !livresRanges.Contains(livreId)).ToList());
    }

    private SagaCollectionDto Comparer(GroupeSaga groupe, IReadOnlyDictionary<string, SerieRetrouvee> series)
    {
        var retrouvees = AssistantSagasCollection.ConstruireClesPossibles(groupe.Cle)
            .Select(cle => series.GetValueOrDefault(cle))
            .OfType<SerieRetrouvee>()
            .ToList();
        var meilleure = retrouvees
            .Select(retrouvee => new { retrouvee.EstAncienne, Serie = TrouverSerie(retrouvee.Resultat, groupe.Cle) })
            .Where(resultat => resultat.Serie is not null)
            .MaxBy(resultat => resultat.Serie!.Tomes.Count);
        if (meilleure is not null)
        {
            return AssistantSagasCollection.Comparer(
                groupe,
                meilleure.Serie,
                meilleure.EstAncienne ? EtatSaga.AVerifier : EtatSaga.Trouvee);
        }

        // Un catalogue n'a pas répondu : les tomes déjà trouvés sont montrés, la saga reste à vérifier.
        var seriePartielle = TrouverSeriePartielle(groupe.Cle);
        return AssistantSagasCollection.Comparer(
            groupe,
            seriePartielle,
            retrouvees.Any(retrouvee => !retrouvee.EstAncienne) ? EtatSaga.Introuvable : EtatSaga.AVerifier);
    }

    // « Léonard est toujours un génie » ne nomme pas sa saga : sans ce rattachement, il serait annoncé manquant
    // tant que la liste complète de la saga n'est pas gardée en base.
    private IReadOnlyList<GroupeSaga> CompleterAvecSeriesPartielles(IReadOnlyList<GroupeSaga> groupes, IReadOnlyList<LivreARanger> livres)
    {
        var indexPartiel = new IndexTomesConnus();
        foreach (var serie in groupes.Select(groupe => TrouverSeriePartielle(groupe.Cle)).OfType<SerieRegroupee>())
        {
            indexPartiel.Ajouter(serie);
        }

        var livresRanges = groupes.SelectMany(groupe => groupe.Livres).Select(livre => livre.LivreId).ToHashSet();
        var complements = AssistantSagasCollection
            .Regrouper(livres.Where(livre => !livresRanges.Contains(livre.LivreId)).ToList(), indexPartiel)
            .ToDictionary(groupe => groupe.Cle, groupe => groupe.Livres);
        return groupes
            .Select(groupe => complements.TryGetValue(groupe.Cle, out var ajouts)
                ? groupe with { Livres = [.. groupe.Livres, .. ajouts] }
                : groupe)
            .ToList();
    }

    private SerieRegroupee? TrouverSeriePartielle(string cle) =>
        AssistantSagasCollection.ConstruireClesPossibles(cle)
            .Select(clePossible => memoire.Get<ResultatSeries>(ServiceRechercheSeries.ConstruireCleMemoirePartielle(clePossible)))
            .Select(resultat => resultat is null ? null : TrouverSerie(resultat, cle))
            .FirstOrDefault(serie => serie is not null);

    private static SerieRegroupee? TrouverSerie(ResultatSeries resultat, string cle) =>
        resultat.Series.FirstOrDefault(serie => AssistantSagasCollection.SimplifierCle(serie.Cle) == cle);
}
