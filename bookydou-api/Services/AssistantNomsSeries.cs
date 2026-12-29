using System.Text;

namespace Bookydou.Api.Services;

// Retrouve une série connue malgré une orthographe approximative : « strompf » → « Les Schtroumpfs ».
internal static class AssistantNomsSeries
{
    private const double RessemblanceMinimum = 0.74;
    private const int LongueurMinimum = 4;

    private static readonly IReadOnlyList<SerieConnue> Series = CatalogueSeriesConnues.Noms
        .Select(nom => ConstruireSerie(nom))
        .ToArray();

    // Renvoie null quand le nom est déjà bien écrit ou qu'aucune série connue ne lui ressemble assez.
    public static string? Corriger(string terme)
    {
        var recherche = ConstruireSerie(terme);
        if (recherche.Compact.Length < LongueurMinimum || Series.Any(serie => serie.Compact == recherche.Compact))
        {
            return null;
        }

        var meilleure = Series
            .Select(serie => new { serie.Nom, Ressemblance = CalculerRessemblance(recherche, serie) })
            .MaxBy(resultat => resultat.Ressemblance);
        return meilleure is not null && meilleure.Ressemblance >= RessemblanceMinimum ? meilleure.Nom : null;
    }

    // Écriture habituelle d'une série connue : « ONE PIECE » → « One Piece ».
    public static string? TrouverNom(string cle) => Series.FirstOrDefault(serie => serie.Cle == cle)?.Nom;

    // Propositions affichées pendant la frappe, sans appel extérieur.
    public static IReadOnlyList<string> Proposer(string terme, int nombreMax)
    {
        var recherche = ConstruireSerie(terme);
        if (recherche.Compact.Length < 3)
        {
            return [];
        }

        return Series
            .Select(serie => new { serie.Nom, serie.Compact, Score = CalculerScoreProposition(recherche, serie) })
            .Where(resultat => resultat.Score >= RessemblanceMinimum)
            .OrderByDescending(resultat => resultat.Score)
            .ThenBy(resultat => resultat.Compact.Length)
            .Take(nombreMax)
            .Select(resultat => resultat.Nom)
            .ToList();
    }

    private static double CalculerScoreProposition(SerieConnue recherche, SerieConnue serie)
    {
        if (serie.Compact.StartsWith(recherche.Compact, StringComparison.Ordinal))
        {
            return 2;
        }

        if (recherche.Compact.Length >= LongueurMinimum
            && serie.Cle.Split(' ').Any(mot => mot.StartsWith(recherche.Compact, StringComparison.Ordinal)))
        {
            return 1.5;
        }

        if (recherche.Compact.Length < LongueurMinimum)
        {
            return 0;
        }

        return recherche.Squelette.Length >= LongueurMinimum
            && serie.Squelette.StartsWith(recherche.Squelette, StringComparison.Ordinal)
                ? 1
                : CalculerRessemblance(recherche, serie);
    }

    // Moyenne de la ressemblance lettre à lettre et de celle des consonnes, proche de ce qu'on entend.
    private static double CalculerRessemblance(SerieConnue gauche, SerieConnue droite)
    {
        return (Ressemblance(gauche.Compact, droite.Compact) + Ressemblance(gauche.Squelette, droite.Squelette)) / 2;
    }

    private static double Ressemblance(string gauche, string droite)
    {
        var longueur = Math.Max(gauche.Length, droite.Length);
        return longueur == 0 ? 0 : 1 - (OutilsRechercheTexteLivres.DistanceEdition(gauche, droite) / (double)longueur);
    }

    private static SerieConnue ConstruireSerie(string nom)
    {
        var cle = AssistantTitreSerie.ConstruireCle(nom);
        return new SerieConnue(
            nom,
            cle,
            cle.Replace(" ", string.Empty, StringComparison.Ordinal),
            string.Concat(cle.Split(' ').Select(ConstruireSquelette)));
    }

    private static string ConstruireSquelette(string mot)
    {
        var simplifie = mot
            .Replace("sch", "s", StringComparison.Ordinal)
            .Replace("ch", "s", StringComparison.Ordinal)
            .Replace("ph", "f", StringComparison.Ordinal)
            .Replace("qu", "c", StringComparison.Ordinal)
            .Replace('k', 'c')
            .Replace('q', 'c')
            .Replace('z', 's')
            .Replace("x", "cs", StringComparison.Ordinal);
        if (simplifie.Length > 3)
        {
            simplifie = simplifie.TrimEnd('s');
        }

        var constructeur = new StringBuilder(simplifie.Length);
        for (var index = 0; index < simplifie.Length; index++)
        {
            var lettre = simplifie[index];
            var estVoyelle = lettre is 'a' or 'e' or 'i' or 'o' or 'u' or 'y' or 'h';
            if ((index > 0 && estVoyelle) || (constructeur.Length > 0 && constructeur[^1] == lettre))
            {
                continue;
            }

            constructeur.Append(lettre);
        }

        return constructeur.ToString();
    }

    private sealed record SerieConnue(string Nom, string Cle, string Compact, string Squelette);
}
