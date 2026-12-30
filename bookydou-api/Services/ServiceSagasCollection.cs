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
        var seriePartielle = AssistantSagasCollection.ConstruireClesPossibles(groupe.Cle)
            .Select(cle => memoire.Get<ResultatSeries>(ServiceRechercheSeries.ConstruireCleMemoirePartielle(cle)))
            .Select(resultat => resultat is null ? null : TrouverSerie(resultat, groupe.Cle))
            .FirstOrDefault(serie => serie is not null);
        return AssistantSagasCollection.Comparer(
            groupe,
            seriePartielle,
            retrouvees.Any(retrouvee => !retrouvee.EstAncienne) ? EtatSaga.Introuvable : EtatSaga.AVerifier);
    }

    private static SerieRegroupee? TrouverSerie(ResultatSeries resultat, string cle) =>
        resultat.Series.FirstOrDefault(serie => AssistantSagasCollection.SimplifierCle(serie.Cle) == cle);
}
