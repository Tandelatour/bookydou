namespace Bookydou.Api.Services;

// Tient l'index à jour : tout est lu une première fois, puis seulement les séries enregistrées depuis.
// Un seul usage à la fois, l'index pouvant être complété entre deux lectures.
public sealed class ServiceIndexTomes(ServiceMemoireSeries memoireSeries) : IDisposable
{
    // Une série enregistrée pendant la lecture précédente peut porter une date un peu plus ancienne.
    private static readonly TimeSpan Recouvrement = TimeSpan.FromMinutes(1);

    private readonly SemaphoreSlim _acces = new(1, 1);
    private readonly IndexTomesConnus _index = new();
    private DateTime _derniereMiseAJour = DateTime.UnixEpoch;

    internal async Task<TResultat> UtiliserAsync<TResultat>(Func<IndexTomesConnus, TResultat> usage, CancellationToken cancellationToken)
    {
        await _acces.WaitAsync(cancellationToken);
        try
        {
            var derniereMiseAJour = _derniereMiseAJour;
            await foreach (var (serie, date) in memoireSeries.LireSeriesPrincipalesAsync(derniereMiseAJour - Recouvrement, cancellationToken))
            {
                _index.Ajouter(serie);
                derniereMiseAJour = date > derniereMiseAJour ? date : derniereMiseAJour;
            }

            _derniereMiseAJour = derniereMiseAJour;
            return usage(_index);
        }
        finally
        {
            _acces.Release();
        }
    }

    public void Dispose() => _acces.Dispose();
}
