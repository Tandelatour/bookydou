namespace Bookydou.Api.Services;

// Compare le titre d'un livre à celui d'un tome malgré les différences de saisie entre catalogues :
// « Harry Potter et la coupe de feu : Serpentard (Éd. collector) J. K. Rowling » est « Harry Potter et la Coupe de Feu ».
internal static class AssistantTitresTomes
{
    private const int LongueurMinimumNomAuteur = 3;

    // Ce qui suit décrit l'édition ou les auteurs, jamais le titre.
    private static readonly string[] DebutsMentions = [" (", " [", " / ", " ; "];
    private static readonly string[] SeparateursParties = [" : ", ": ", " - ", " – ", " — "];

    // Le titre entier, puis chacune de ses parties : la bonne est tantôt la première, tantôt le sous-titre.
    public static string[] ExtraireParties(string? titre)
    {
        if (string.IsNullOrWhiteSpace(titre))
        {
            return [];
        }

        var fin = DebutsMentions
            .Select(debut => titre.IndexOf(debut, StringComparison.Ordinal))
            .Where(position => position > 0)
            .DefaultIfEmpty(titre.Length)
            .Min();
        var utile = titre[..fin];
        return utile.Split(SeparateursParties, StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries)
            .Prepend(utile)
            .Distinct()
            .ToArray();
    }

    // Mots du titre sans ceux de la série : vide quand le tome porte simplement le nom de la série.
    public static string ConstruireCleSansSerie(string titre, string cleSerie)
    {
        var motsSerie = cleSerie.Split(' ');
        return string.Join(' ', AssistantTitreSerie.ConstruireCle(titre).Split(' ').Where(mot => !motsSerie.Contains(mot)));
    }

    public static string[] ExtraireNomsAuteurs(string? auteurTexte) =>
        OutilsRechercheTexteLivres.ExtraireJetons(auteurTexte)
            .Where(nom => nom.Length >= LongueurMinimumNomAuteur)
            .Distinct()
            .ToArray();

    // Un même auteur est noté sous son nom ou son pseudonyme selon les éditions : ceux de toute la série comptent.
    public static string[] ExtraireNomsAuteurs(SerieRegroupee serie) =>
        serie.Tomes.SelectMany(tome => ExtraireNomsAuteurs(tome.Livre.AuteurTexte)).Distinct().ToArray();
}
