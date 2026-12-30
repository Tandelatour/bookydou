namespace Bookydou.Api.Services;

// Un même nom peut couvrir deux listes de tomes : les romans « La Tour sombre » et leur adaptation en bande dessinée,
// ou « Lucky Luke » numéroté depuis 1 chez deux éditeurs. Mélangées, elles donneraient une série qui n'existe pas.
internal static class SeparateurNumerotations
{
    private const int NombreMinimumTomesCommuns = 3;
    // Les romans tirés d'une bande dessinée peuvent être bien plus nombreux que ses albums (« Les Sisters »).
    private const int PartMinimumListePrincipale = 5;

    // La première liste est la principale : celle dont l'ordre est connu, sinon la plus ancienne.
    public static List<List<EditionTome>> Separer(List<EditionTome> editions)
    {
        var listes = SeparerAdaptations(editions).SelectMany(SeparerParEditeur).ToList();
        var nombreTomesMaximum = listes.Max(CompterTomes);
        return listes
            .OrderByDescending(liste => liste.Any(edition => edition.Origine == OrigineNumero.Position))
            .ThenByDescending(liste => CompterTomes(liste) * PartMinimumListePrincipale >= nombreTomesMaximum)
            // L'œuvre d'origine est parue avant ses adaptations et ses rééditions renumérotées.
            .ThenBy(TrouverAnciennete)
            .ToList();
    }

    // Quelques numéros épars d'une réédition ne font pas une seconde série.
    public static bool EstUneSerieDistincte(List<EditionTome> liste)
    {
        var numeros = liste.Select(edition => edition.Numero).Distinct().Order().ToList();
        // Un hors-série numéroté 100 ne doit pas faire passer les quarante premiers tomes pour des numéros épars.
        return numeros.Count >= NombreMinimumTomesCommuns && numeros.Count * 2 >= numeros[(numeros.Count - 1) * 9 / 10];
    }

    // Les mêmes numéros, chez d'autres éditeurs, signés par quelqu'un que les autres éditions ignorent :
    // le scénariste de la bande dessinée tirée des romans, ou l'auteur des romans tirés de la bande dessinée.
    private static List<List<EditionTome>> SeparerAdaptations(List<EditionTome> editions)
    {
        var parEditeur = editions.ToLookup(NormaliserEditeur);
        var auteurs = editions
            .SelectMany(edition => AssistantCoherenceSeries.ExtraireAuteurs(edition.Livre).Select(auteur => (auteur, edition)))
            .GroupBy(element => element.auteur, element => element.edition)
            .Where(groupe => CompterTomes(groupe) >= NombreMinimumTomesCommuns)
            .OrderByDescending(groupe => groupe.Count());
        foreach (var auteur in auteurs)
        {
            var adaptation = auteur.Select(NormaliserEditeur).Distinct().SelectMany(editeur => parEditeur[editeur]).ToList();
            var autres = editions.Except(adaptation).ToList();
            // Sans titre à comparer, rien ne prouve que ce sont d'autres livres : ce peut être un traducteur ou un préfacier.
            var communs = adaptation.Select(edition => edition.Numero)
                .Intersect(autres.Where(ADeTitre).Select(edition => edition.Numero))
                .Count();
            if (CompterTomes(auteur) * 2 >= CompterTomes(adaptation)
                && communs >= NombreMinimumTomesCommuns
                && TrouverAnciennete(adaptation) > TrouverAnciennete(autres)
                && CompterAccords(autres, adaptation).Accords == 0)
            {
                return [.. SeparerAdaptations(autres), adaptation];
            }
        }

        return [editions];
    }

    private static List<List<EditionTome>> SeparerParEditeur(List<EditionTome> editions)
    {
        var editeurs = editions
            .GroupBy(NormaliserEditeur)
            .Where(groupe => groupe.Key.Length > 0 && CompterTomes(groupe) >= NombreMinimumTomesCommuns)
            .OrderByDescending(groupe => groupe.Any(edition => edition.Origine == OrigineNumero.Position))
            .ThenByDescending(groupe => groupe.Count())
            .Select(groupe => groupe.ToList())
            .ToList();
        var listes = new List<List<EditionTome>>();
        var restants = new List<List<EditionTome>>(editeurs);
        while (restants.Count > 0)
        {
            // Les éditeurs qui donnent les mêmes titres d'abord ; ceux qui n'en donnent aucun en dernier.
            var choix = restants
                .SelectMany(editeur => listes.Select(liste => (Editeur: editeur, Liste: liste, Comparaison: CompterAccords(liste, editeur))))
                .Where(couple => !SontDifferentes(couple.Comparaison))
                .OrderByDescending(couple => couple.Comparaison.Accords)
                // Sans titre commun, l'éditeur suivant reprend la liste la plus ancienne (« Les Schtroumpfs », Dupuis puis Le Lombard).
                .ThenBy(couple => TrouverAnciennete(couple.Editeur))
                .ThenBy(couple => TrouverAnciennete(couple.Liste))
                .FirstOrDefault();
            var nouveau = restants.Find(editeur => listes.All(liste => SontDifferentes(CompterAccords(liste, editeur))));
            if (nouveau is not null && choix.Comparaison.Accords == 0)
            {
                listes.Add([.. nouveau]);
                restants.Remove(nouveau);
                continue;
            }

            choix.Liste.AddRange(choix.Editeur);
            restants.Remove(choix.Editeur);
        }

        if (listes.Count < 2)
        {
            return [editions];
        }

        // Les éditeurs de un ou deux tomes suivent la liste qui donne le même titre ou les mêmes auteurs au même numéro.
        foreach (var edition in editions.Except(editeurs.SelectMany(editeur => editeur)).ToList())
        {
            listes.MaxBy(liste => CalculerProximite(liste, edition))!.Add(edition);
        }

        return listes;
    }

    private static bool SontDifferentes((int Accords, int Desaccords) comparaison)
    {
        return comparaison.Desaccords >= NombreMinimumTomesCommuns && comparaison.Desaccords > comparaison.Accords * 2;
    }

    private static (int Accords, int Desaccords) CompterAccords(List<EditionTome> liste, List<EditionTome> editeur)
    {
        var titres = liste.Where(ADeTitre).ToLookup(edition => edition.Numero);
        var comparaisons = editeur
            .Where(edition => ADeTitre(edition) && titres.Contains(edition.Numero))
            .GroupBy(edition => edition.Numero)
            .Select(tome => tome.Any(edition => titres[tome.Key]
                .Any(autre => AssistantRegroupementSeries.EstMemeTitre(edition.TitreTome, autre.TitreTome))))
            .ToList();
        return (comparaisons.Count(accord => accord), comparaisons.Count(accord => !accord));
    }

    private static int CalculerProximite(List<EditionTome> liste, EditionTome edition)
    {
        var memeNumero = liste.Where(autre => autre.Numero == edition.Numero).ToList();
        var memeTitre = ADeTitre(edition) && memeNumero.Any(autre => ADeTitre(autre)
            && AssistantRegroupementSeries.EstMemeTitre(edition.TitreTome, autre.TitreTome));
        var auteurs = AssistantCoherenceSeries.ExtraireAuteurs(edition.Livre);
        var memesAuteurs = liste.Any(autre => AssistantCoherenceSeries.ExtraireAuteurs(autre.Livre).SetEquals(auteurs));
        return (memeTitre ? 2 : 0) + (memesAuteurs ? 1 : 0);
    }

    private static DateTime TrouverAnciennete(List<EditionTome> liste) => liste.Min(edition => edition.Livre.DatePublication) ?? DateTime.MaxValue;

    private static string NormaliserEditeur(EditionTome edition) => AssistantCoherenceSeries.NormaliserEditeur(edition.Livre.Editeur);

    private static bool ADeTitre(EditionTome edition) => OutilsRechercheTexteLivres.NormaliserCompact(edition.TitreTome).Length > 0;

    private static int CompterTomes(IEnumerable<EditionTome> editions) => editions.Select(edition => edition.Numero).Distinct().Count();
}
