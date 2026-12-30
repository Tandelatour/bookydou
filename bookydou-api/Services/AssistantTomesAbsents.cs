namespace Bookydou.Api.Services;

// Numéros à redemander aux catalogues : ceux qui manquent dans la liste trouvée, et ceux qui pourraient la suivre.
internal static class AssistantTomesAbsents
{
    private const int NombreNumerosSuivants = 6;
    private const int NombreMaximumNumeros = 48;

    public static int[] ListerNumeros(IReadOnlyList<SerieRegroupee> series, string nomSerie)
    {
        var cle = AssistantTitreSerie.ConstruireCle(nomSerie);
        var numeros = series
            .Where(serie => serie.Cle == cle)
            .Take(1)
            .SelectMany(serie => serie.Tomes)
            .Select(tome => tome.Numero)
            .ToHashSet();
        return numeros.Count == 0
            ? []
            : Enumerable.Range(1, numeros.Max() + NombreNumerosSuivants)
                .Where(numero => !numeros.Contains(numero))
                .Take(NombreMaximumNumeros)
                .ToArray();
    }

    // « Chaud devant », volume 37, est rangé par la BnF sous « Cédric » sans que sa notice donne ce nom.
    public static IEnumerable<EditionCatalogue> Rattacher(IEnumerable<EditionCatalogue> editions, string nomSerie, int[] numeros)
    {
        return editions.Select(edition =>
            edition.Notice is { TitreTome: null } notice
            && numeros.Contains(notice.Numero)
            && !$" {AssistantTitreSerie.ConstruireCle(notice.Serie)} ".Contains($" {AssistantTitreSerie.ConstruireCle(nomSerie)} ", StringComparison.Ordinal)
                ? edition with { Notice = new TitreSerie(nomSerie, notice.Numero, notice.Serie, true) }
                : edition);
    }
}
