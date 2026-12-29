using System.Text.RegularExpressions;
using Bookydou.Api.Dtos;
using Bookydou.Api.Validations;

namespace Bookydou.Api.Services;

// Met en avant les livres connus et regroupe les éditions d'une même œuvre. La notoriété vient des lecteurs,
// des notes et des éditions recensés par Open Library ; les autres sources n'en donnent pas.
internal static partial class AssistantNotorieteLivres
{
    // En dessous, une œuvre n'est pas assez connue pour reléguer les autres résultats.
    private const int NotorieteLivreConnu = 200;
    private const int NotorieteMinimum = 100;
    private const double PartMinimumDuPlusConnu = 0.01;
    private const int BonusMaximum = 200;

    private static readonly string[] ImprimeursALaDemande =
        ["independently published", "createspace", "creative media partners", "publisher not identified", "spark publishing"];

    public static int Calculer(int? nombreEditions, int? nombreLecteurs, int? nombreNotes)
    {
        return ((nombreEditions ?? 0) * 5) + (nombreLecteurs ?? 0) + ((nombreNotes ?? 0) * 3);
    }

    // Échelle logarithmique : 100 lecteurs comptent déjà, 10 000 n'écrasent pas la pertinence du titre.
    public static int CalculerBonus(int notoriete) => Math.Min(BonusMaximum, (int)(45 * Math.Log10(1 + notoriete)));

    // Rassemble les éditions d'une même œuvre, la meilleure en premier. La notoriété trouvée pour l'une vaut pour toutes.
    public static List<OeuvreTrouvee> RegrouperParOeuvre(IEnumerable<LivreEvalue> livres)
    {
        var oeuvres = new List<List<LivreEvalue>>();
        foreach (var livre in livres.OrderByDescending(livre => livre.Score))
        {
            var oeuvre = oeuvres.FirstOrDefault(editions => editions.Any(edition => EstMemeOeuvre(edition, livre)));
            if (oeuvre is null)
            {
                oeuvres.Add([livre]);
            }
            else
            {
                oeuvre.Add(livre);
            }
        }

        return oeuvres
            .Select(editions => new OeuvreTrouvee(editions, editions.Max(edition => edition.Notoriete)))
            .OrderByDescending(oeuvre => oeuvre.Score)
            .ToList();
    }

    public static bool ContientLivreConnu(IEnumerable<SuggestionAvecScore> suggestions, string terme)
    {
        var jetons = OutilsRechercheTexteLivres.ExtraireJetonsSignificatifs(terme);
        return suggestions.Any(suggestion => suggestion.Suggestion is not null
            && suggestion.Notoriete >= NotorieteLivreConnu
            && CorrespondExactement(suggestion.Suggestion, jetons));
    }

    // Dès qu'un livre répond exactement à la recherche, les résultats approchants passent au second plan ;
    // si ce livre est connu, les livres confidentiels aussi.
    public static Func<OeuvreTrouvee, bool> ConstruireFiltreSecondaire(IReadOnlyList<OeuvreTrouvee> oeuvres, string terme)
    {
        var jetons = OutilsRechercheTexteLivres.ExtraireJetonsSignificatifs(terme);
        bool Correspond(OeuvreTrouvee oeuvre) => oeuvre.Editions.Any(edition => CorrespondExactement(edition.Suggestion, jetons));
        var exactes = oeuvres.Where(oeuvre => Correspond(oeuvre) && !EstImpressionALaDemande(oeuvre)).ToList();
        if (jetons.Length == 0 || exactes.Count == 0)
        {
            return _ => false;
        }

        var plusConnu = exactes.Max(oeuvre => oeuvre.Notoriete);
        var minimum = plusConnu < NotorieteLivreConnu ? 0 : Math.Max(NotorieteMinimum, plusConnu * PartMinimumDuPlusConnu);
        return oeuvre => !oeuvre.Editions.Any(edition => edition.EstLocal)
            && (oeuvre.Notoriete < minimum
                || EstImpressionALaDemande(oeuvre)
                || (minimum > 0 && oeuvre.Editions.All(edition => edition.EstLangueEtrangere))
                || !Correspond(oeuvre));
    }

    // Carnets, résumés et copies vendus sous le nom d'un livre connu.
    private static bool EstImpressionALaDemande(OeuvreTrouvee oeuvre)
    {
        return oeuvre.Notoriete < NotorieteLivreConnu && oeuvre.Editions.All(edition =>
        {
            var editeur = OutilsRechercheTexteLivres.NormaliserTexte(edition.Suggestion.Editeur);
            return ImprimeursALaDemande.Any(imprimeur => editeur.Contains(imprimeur, StringComparison.Ordinal));
        });
    }

    // « étrange » ressemble à « étranger », mais n'est pas ce qui est cherché.
    private static bool CorrespondExactement(SuggestionLivreDto livre, string[] jetons)
    {
        var mots = OutilsRechercheTexteLivres.ExtraireJetons(
            $"{livre.Titre} {livre.AuteurTexte} {livre.Editeur} {livre.EditionNom} {livre.Tome}");
        return jetons.All(jeton => mots.Any(mot => mot.StartsWith(jeton, StringComparison.Ordinal)));
    }

    private static bool EstMemeOeuvre(LivreEvalue gauche, LivreEvalue droite)
    {
        if (gauche.Isbn is not null && gauche.Isbn == droite.Isbn)
        {
            return true;
        }

        return gauche.CleTitre == droite.CleTitre
            && (gauche.MotsAuteur.Length == 0 || droite.MotsAuteur.Length == 0 || gauche.MotsAuteur.Intersect(droite.MotsAuteur).Any());
    }

    // « 1984 : roman » et « 1984 (Illustré et annoté) » désignent la même œuvre que « 1984 ».
    public static string ConstruireCleTitre(string titre, string? tome)
    {
        var titreCourt = ExpressionMentionEdition().Replace(titre, string.Empty);
        var cle = AssistantTitreSerie.ConstruireCle(string.IsNullOrWhiteSpace(titreCourt) ? titre : titreCourt);
        return $"{cle}|{AssistantTitreSerie.LireNumero(tome)}";
    }

    [GeneratedRegex(@"\s*\([^)]*\)\s*$|\s*[:;,\-–]\s*(?:roman|romans|nouvelle|nouvelles|récit|texte intégral|édition \w+)\s*$", RegexOptions.IgnoreCase, 100)]
    private static partial Regex ExpressionMentionEdition();
}

internal sealed record LivreEvalue(
    SuggestionLivreDto Suggestion,
    int Score,
    int Notoriete,
    bool EstLocal,
    bool EstLangueEtrangere,
    int NombreJetons,
    int NombreJetonsCouverts)
{
    public string? Isbn { get; } = ValidationIsbn.EstValide(Suggestion.Isbn)
        ? ValidationIsbn.ConvertirEn13(Suggestion.Isbn!)
        : null;

    public string CleTitre { get; } = AssistantNotorieteLivres.ConstruireCleTitre(Suggestion.Titre, Suggestion.Tome);

    public string[] MotsAuteur { get; } = OutilsRechercheTexteLivres.ExtraireJetons(Suggestion.AuteurTexte).Where(mot => mot.Length > 2).ToArray();
}

// Editions : de la meilleure à la moins bonne.
internal sealed record OeuvreTrouvee(IReadOnlyList<LivreEvalue> Editions, int Notoriete)
{
    public int Score { get; } = Editions[0].Score + AssistantNotorieteLivres.CalculerBonus(Notoriete);
}
