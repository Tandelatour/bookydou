using System.Text.RegularExpressions;

namespace Bookydou.Api.Services;

// Lit le nom de série, le numéro et le titre du tome dans un titre de catalogue :
// « Les Schtroumpfs. 1, Les Schtroumpfs noirs » (BnF) ou « Les Schtroumpfs - tome 01 - Les Schtroumpfs noirs » (Google Books).
internal static class AssistantTitreSerie
{
    private static readonly TimeSpan DelaiMax = TimeSpan.FromMilliseconds(100);

    // « Série, tome 3 : Titre », « Série (Tome 3) - Titre », « Série - tome 3 Titre », « Série T3 ».
    private static readonly Regex ExpressionTomeExplicite = new(
        @"^(?<serie>.+?)[\s.,:;(\[\-–—]+(?i:tome|volume|vol\.?|t\.?|livre|num[ée]ro|n°|#)\s*(?<numero>\d{1,3}|[IVXL]{1,7})[\])]*(?:\s*[,.:;/\-–—]+\s*(?<titre>.+)|\s+(?<titre>\p{Lu}.+)|\s*)$",
        RegexOptions.Compiled | RegexOptions.NonBacktracking,
        DelaiMax);

    // « Série. 3, Titre », « Série - 3 », « Série 3 » ; un chiffre romain n'est accepté qu'après une ponctuation.
    private static readonly Regex ExpressionNumeroSeul = new(
        @"^(?<serie>.+?)(?:(?:\s*[.,;]\s*|\s+[\-–—]\s+|\s+)\[?(?<numero>\d{1,3})|\s*[.,;]\s*\[?(?<numero>[IVXL]{1,7}))\]?(?:(?:\s*[,.:;]\s*|\s+[\-–—]\s+)(?<titre>.+)|\s*)$",
        RegexOptions.Compiled | RegexOptions.NonBacktracking,
        DelaiMax);

    private static readonly Regex ExpressionMentionEdition = new(
        @"\s*[,.:(/\-–—]\s*(?:nouvelle\s+)?[ée]dition\b.*$",
        RegexOptions.Compiled | RegexOptions.IgnoreCase | RegexOptions.NonBacktracking,
        DelaiMax);

    // « Les Schtroumpfs, Tome 2 (French Edition) ».
    private static readonly Regex ExpressionParentheseEdition = new(
        @"\s*\([^)]*[ée]dition[^)]*\)",
        RegexOptions.Compiled | RegexOptions.IgnoreCase | RegexOptions.NonBacktracking,
        DelaiMax);

    // « Le Seigneur des anneaux (The Lord of the Rings) ».
    private static readonly Regex ExpressionParentheseFinale = new(
        @"\s*\([^)]*\)\s*$",
        RegexOptions.Compiled | RegexOptions.NonBacktracking,
        DelaiMax);

    private static readonly Regex ExpressionNumeroFinal = new(
        @"^(?<nom>.*\D)\s*\b\d{1,3}$",
        RegexOptions.Compiled | RegexOptions.NonBacktracking,
        DelaiMax);

    private static readonly Regex ExpressionMotTomeFinal = new(
        @"\s+(?:tomes?|volumes?|vol\.?|t\.?|livre|num[ée]ro|n°)\s*$",
        RegexOptions.Compiled | RegexOptions.IgnoreCase | RegexOptions.NonBacktracking,
        DelaiMax);

    private static readonly string[] PrefixesFacultatifs = ["aventures ", "album "];

    private static readonly Dictionary<string, string> ClesCatalogues = new()
    {
        ["gaston lagaffe"] = "gaston",
        ["lastman"] = "last man",
    };

    private static readonly char[] Ponctuation = [' ', '.', ',', ':', ';', '-', '–', '—', '(', '[', '/'];

    public static TitreSerie? Analyser(string? titre)
    {
        if (string.IsNullOrWhiteSpace(titre))
        {
            return null;
        }

        var titreNettoye = ExpressionParentheseEdition.Replace(titre, string.Empty).Trim();
        var correspondance = ExpressionTomeExplicite.Match(titreNettoye);
        var estExplicite = correspondance.Success;
        if (!estExplicite)
        {
            correspondance = ExpressionNumeroSeul.Match(titreNettoye);
        }

        if (!correspondance.Success || ConvertirNumero(correspondance.Groups["numero"].Value) is not int numero)
        {
            return null;
        }

        var serie = ExpressionMentionEdition.Replace(correspondance.Groups["serie"].Value, string.Empty);
        serie = ExpressionParentheseFinale.Replace(serie, string.Empty).Trim(Ponctuation);
        var titreTome = ExpressionMentionEdition.Replace(correspondance.Groups["titre"].Value, string.Empty).Trim(Ponctuation);
        return ConstruireCle(serie).Length == 0
            ? null
            : new TitreSerie(serie, numero, titreTome.Length == 0 ? null : titreTome, estExplicite);
    }

    // Numéro contenu dans le champ « Tome » d'une fiche : « Tome 3 », « 3 », « Vol. III ».
    public static int? LireNumero(string? tome)
    {
        return string.IsNullOrWhiteSpace(tome) ? null : Analyser($"serie, {tome.Trim()}")?.Numero;
    }

    // « Les Schtroumpfs » et « Schtroumpfs » désignent la même série : les articles et la ponctuation sont ignorés.
    public static string ConstruireCle(string? nom)
    {
        var jetons = OutilsRechercheTexteLivres.ExtraireJetonsSignificatifs(nom);
        var cle = jetons.Length > 0
            ? string.Join(' ', jetons)
            : OutilsRechercheTexteLivres.NormaliserTexte(nom);
        // « Les Aventures de Blake et Mortimer » et « Blake et Mortimer » sont la même série, selon l'année du catalogue.
        var prefixe = PrefixesFacultatifs.FirstOrDefault(prefixe => cle.StartsWith(prefixe, StringComparison.Ordinal));
        cle = prefixe is null ? cle : cle[prefixe.Length..];
        return ClesCatalogues.GetValueOrDefault(cle, cle);
    }

    // « Gaston Lagaffe » et « Lastman » sont presque introuvables sous ces noms : la BnF écrit « Gaston » et « Last man ».
    public static string RemplacerParNomCatalogue(string nom)
    {
        var cle = ConstruireCle(nom);
        return ClesCatalogues.ContainsValue(cle) ? cle : nom;
    }

    // « Les Aventures de Tintin : Le Lotus bleu (Tintin) » → « Le Lotus bleu ».
    public static string RetirerNomSerie(string titre, string serie)
    {
        var cle = ConstruireCle(serie);
        bool EstLaSerie(string partie) => ConstruireCle(partie) is var clePartie
            && (clePartie == cle || clePartie == $"aventure {cle}");
        var parties = ExpressionParentheseFinale.Replace(titre, string.Empty)
            .Split([" : ", ": "], StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
        var utiles = parties.Where(partie => !EstLaSerie(partie)).ToArray();
        return utiles.Length == 0 ? titre : string.Join(" : ", utiles);
    }

    // « one piece tome 12 » cherche la série entière.
    public static string RetirerNumeroTome(string terme)
    {
        var correspondance = ExpressionNumeroFinal.Match(terme.Trim());
        return correspondance.Success
            ? ExpressionMotTomeFinal.Replace(correspondance.Groups["nom"].Value, string.Empty).Trim()
            : terme.Trim();
    }

    private static int? ConvertirNumero(string valeur)
    {
        if (int.TryParse(valeur, out var numero))
        {
            return numero;
        }

        var total = 0;
        for (var index = 0; index < valeur.Length; index++)
        {
            var courant = ValeurRomaine(valeur[index]);
            var suivant = index + 1 < valeur.Length ? ValeurRomaine(valeur[index + 1]) : 0;
            total += courant < suivant ? -courant : courant;
        }

        return total > 0 ? total : null;
    }

    private static int ValeurRomaine(char lettre) => lettre switch
    {
        'I' => 1,
        'V' => 5,
        'X' => 10,
        'L' => 50,
        _ => 0,
    };
}

internal sealed record TitreSerie(string Serie, int Numero, string? TitreTome, bool EstExplicite);
