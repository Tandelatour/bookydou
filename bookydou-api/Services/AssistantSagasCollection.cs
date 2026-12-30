using Bookydou.Api.Dtos;

namespace Bookydou.Api.Services;

// Réunit les livres d'une collection par saga, puis compare chaque saga à la liste complète de ses tomes.
internal static class AssistantSagasCollection
{
    private const string PrefixeAventures = "aventures ";
    private const int NombreMaximumNumerosSansFiche = 30;

    // « Les Aventures de Tintin » et « Tintin » sont la même saga.
    public static string SimplifierCle(string cle) =>
        cle.StartsWith(PrefixeAventures, StringComparison.Ordinal) ? cle[PrefixeAventures.Length..] : cle;

    // Clés sous lesquelles la saga peut être gardée en base.
    public static string[] ConstruireClesPossibles(string cle) => [cle, $"{PrefixeAventures}{cle}"];

    public static IReadOnlyList<GroupeSaga> Regrouper(IReadOnlyList<LivreARanger> livres, IndexTomesConnus index)
    {
        return livres
            .Select(livre => Ranger(livre, index))
            .OfType<LivreRange>()
            .GroupBy(livre => livre.Present.CleSerie)
            // « Fahrenheit 451 » n'est pas le tome 451 : un nombre sans le mot « tome » ne suffit pas à lui seul.
            .Where(groupe => groupe.Any(livre => livre.EstSur) || CompterNumeros(groupe) > 1)
            .Select(groupe => new GroupeSaga(
                groupe.Key,
                groupe.GroupBy(livre => livre.NomSerie)
                    .OrderByDescending(noms => noms.Count())
                    .First().Key,
                groupe.Select(livre => livre.Present).ToList()))
            .ToList();
    }

    public static SagaCollectionDto Comparer(GroupeSaga groupe, SerieRegroupee? serie, EtatSaga etat)
    {
        var livres = serie is null
            ? groupe.Livres
            : groupe.Livres.Select(livre => livre with { CleSerie = serie.Cle }).ToList();
        var tomes = serie?.Tomes ?? [];
        var livresNumerotes = livres
            .Select(livre => new LivreSagaDto(
                livre.LivreId,
                tomes.FirstOrDefault(tome => livre.EstMemeTome(serie!, tome))?.Numero ?? livre.Numero))
            .OrderBy(livre => livre.Numero ?? int.MaxValue)
            .ToList();
        var numerosPresents = livresNumerotes.Select(livre => livre.Numero).OfType<int>().ToHashSet();
        // Un « tome 0 » est un hors-série, et un tome annoncé mais pas encore paru ne manque à personne.
        var tomesManquants = tomes
            .Where(tome => tome.Numero > 0 && !(tome.Livre.DatePublication > DateTime.UtcNow))
            .Where(tome => !numerosPresents.Contains(tome.Numero) && !livres.Any(livre => livre.EstMemeTome(serie!, tome)))
            .Select(tome => new TomeSerieDto(tome.Numero, tome.Titre, null, tome.Livre))
            .ToList();

        var numerosConnus = numerosPresents.Concat(tomes.Select(tome => tome.Numero)).ToHashSet();
        var numerosSansFiche = Enumerable.Range(1, numerosConnus.Count == 0 ? 0 : numerosConnus.Max())
            .Where(numero => !numerosConnus.Contains(numero))
            .Take(NombreMaximumNumerosSansFiche + 1)
            .ToList();
        return new SagaCollectionDto(
            groupe.Cle,
            serie?.Nom ?? groupe.Nom,
            etat,
            livresNumerotes,
            tomesManquants,
            // Autant de trous signale plutôt une numérotation par année ou par numéro de collection.
            numerosSansFiche.Count > NombreMaximumNumerosSansFiche ? [] : numerosSansFiche);
    }

    private static int CompterNumeros(IEnumerable<LivreRange> livres) =>
        livres.Select(livre => livre.Present.Numero).Distinct().Count();

    private static LivreRange? Ranger(LivreARanger livre, IndexTomesConnus index)
    {
        var present = LivrePresent.Construire(livre.LivreId, livre.Isbn, livre.Titre, livre.Tome);
        var analyse = AssistantTitreSerie.Analyser(livre.Titre);
        var debutTitre = LivrePresent.ExtraireDebutTitre(livre.Titre);
        var cle = SimplifierCle(present.CleSerie);
        var nom = analyse?.Serie ?? debutTitre;
        if (cle.Length > 0 && present.Numero.HasValue && index.ContientSerie(cle))
        {
            return new LivreRange(present with { CleSerie = cle }, nom, true);
        }

        // Le titre peut être celui du tome (« L'Œuf et les Schtroumpfs, tome 4 ») ou ne nommer aucune saga.
        var titres = new[] { analyse?.TitreTome, analyse?.Serie, livre.Titre }
            .Select(titre => OutilsRechercheTexteLivres.NormaliserCompact(titre));
        if (index.Trouver(present.Isbn, titres, livre.AuteurTexte) is { } tomeConnu)
        {
            return new LivreRange(
                present with { CleSerie = tomeConnu.CleSerie, Numero = tomeConnu.Numero },
                nom,
                true);
        }

        if (cle.Length == 0 || present.Numero is null)
        {
            return null;
        }

        // « Harry Potter à l'école des sorciers », tome 1 : rien ne sépare le nom de la saga du titre.
        var estSur = analyse is not null ? analyse.EstExplicite || livre.Tome is not null : debutTitre.Length < livre.Titre.Length;
        return new LivreRange(present with { CleSerie = cle }, nom, estSur);
    }

    private sealed record LivreRange(LivrePresent Present, string NomSerie, bool EstSur);
}

internal sealed record LivreARanger(int LivreId, string? Isbn, string Titre, string? Tome, string AuteurTexte);

internal sealed record GroupeSaga(string Cle, string Nom, IReadOnlyList<LivrePresent> Livres);
