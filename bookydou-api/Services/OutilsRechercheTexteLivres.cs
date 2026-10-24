using System.Globalization;
using System.Text;

namespace Bookydou.Api.Services;

internal static class OutilsRechercheTexteLivres
{
    public static string NormaliserTexte(string? valeur)
    {
        if (string.IsNullOrWhiteSpace(valeur))
        {
            return string.Empty;
        }

        var texteDecompose = valeur.Trim().Normalize(NormalizationForm.FormD);
        var constructeur = new StringBuilder(texteDecompose.Length);
        var espacePrecedent = false;

        foreach (var caractere in texteDecompose)
        {
            var categorie = CharUnicodeInfo.GetUnicodeCategory(caractere);

            if (categorie == UnicodeCategory.NonSpacingMark)
            {
                continue;
            }

            if (char.IsLetterOrDigit(caractere))
            {
                constructeur.Append(char.ToLowerInvariant(caractere));
                espacePrecedent = false;
                continue;
            }

            if (espacePrecedent)
            {
                continue;
            }

            constructeur.Append(' ');
            espacePrecedent = true;
        }

        return constructeur.ToString().Trim();
    }

    public static string NormaliserCompact(string? valeur)
    {
        var normalise = NormaliserTexte(valeur);
        return string.Concat(normalise.Where(caractere => !char.IsWhiteSpace(caractere)));
    }

    public static string[] ExtraireJetons(string? valeur)
    {
        var normalise = NormaliserTexte(valeur);

        return normalise.Length == 0
            ? []
            : normalise.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
    }

    public static string[] ExtraireJetonsSignificatifs(string? valeur)
    {
        return ExtraireJetons(valeur)
            .Where(jeton => jeton.Length > 1 && !MotsVides.Contains(jeton))
            .ToArray();
    }

    public static int CompterJetonsCorrespondants(string? cible, IReadOnlyList<string> jetons)
    {
        if (jetons.Count == 0)
        {
            return 0;
        }

        var cibleNormalisee = NormaliserTexte(cible);

        if (cibleNormalisee.Length == 0)
        {
            return 0;
        }

        // Une faute d'une lettre (« alchimised » pour « Alchemised ») compte comme une correspondance.
        var jetonsCible = cibleNormalisee.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        return jetons.Count(jeton => cibleNormalisee.Contains(jeton, StringComparison.Ordinal)
            || jetonsCible.Any(jetonCible => CorrespondanceJeton(jeton, jetonCible)));
    }

    public static bool CorrespondanceCompacte(string? cible, string termeCompact)
    {
        if (string.IsNullOrWhiteSpace(termeCompact))
        {
            return false;
        }

        var cibleCompacte = NormaliserCompact(cible);
        return cibleCompacte.Contains(termeCompact, StringComparison.Ordinal);
    }

    public static bool CorrespondanceNormalisee(string? cible, string termeNormalise)
    {
        if (string.IsNullOrWhiteSpace(termeNormalise))
        {
            return false;
        }

        var cibleNormalisee = NormaliserTexte(cible);
        return cibleNormalisee.Contains(termeNormalise, StringComparison.Ordinal);
    }

    private static readonly HashSet<string> MotsVides = new(StringComparer.Ordinal)
    {
        "a", "à", "au", "aux", "de", "des", "du", "et", "en", "la", "le", "les", "l", "un", "une",
        "and", "for", "in", "of", "the", "to", "vol", "volume", "tome", "book",
    };

    public static int DistanceEdition(string gauche, string droite)
    {
        var ligne = Enumerable.Range(0, droite.Length + 1).ToArray();
        for (var indexGauche = 1; indexGauche <= gauche.Length; indexGauche++)
        {
            var precedent = ligne[0];
            ligne[0] = indexGauche;
            for (var indexDroite = 1; indexDroite <= droite.Length; indexDroite++)
            {
                var sauvegarde = ligne[indexDroite];
                var cout = gauche[indexGauche - 1] == droite[indexDroite - 1] ? 0 : 1;
                ligne[indexDroite] = Math.Min(Math.Min(ligne[indexDroite] + 1, ligne[indexDroite - 1] + 1), precedent + cout);
                precedent = sauvegarde;
            }
        }

        return ligne[droite.Length];
    }

    public static bool CorrespondanceJeton(string recherche, string valeur)
    {
        if (string.Equals(recherche, valeur, StringComparison.Ordinal)
            || valeur.StartsWith(recherche, StringComparison.Ordinal)
            || recherche.StartsWith(valeur, StringComparison.Ordinal))
        {
            return true;
        }

        if (recherche.Length < 4 || valeur.Length < 4)
        {
            return false;
        }

        return DistanceEdition(recherche, valeur) <= 1
            || (recherche.EndsWith('s') && recherche[..^1] == valeur)
            || (valeur.EndsWith('s') && valeur[..^1] == recherche);
    }
}
