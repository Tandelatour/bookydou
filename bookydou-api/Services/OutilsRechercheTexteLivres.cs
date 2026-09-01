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

        return jetons.Count(jeton => cibleNormalisee.Contains(jeton, StringComparison.Ordinal));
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
}
