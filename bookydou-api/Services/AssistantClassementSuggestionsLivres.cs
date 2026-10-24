using System.Text.RegularExpressions;
using Bookydou.Api.Dtos;
using Bookydou.Api.Validations;

namespace Bookydou.Api.Services;

internal static class AssistantClassementSuggestionsLivres
{
    private const int ScoreMinimum = 40;
    private const int EcartMinimumConfiance = 45;
    private const int ScoreMinimumConfiance = 180;

    public static List<SuggestionLivreDto> ClasserSuggestions(
        IEnumerable<SuggestionAvecScore> suggestions,
        string termeRecherche,
        int nombreMax,
        string? languePrioritaire,
        out bool estConfiant)
    {
        var suggestionsDisponibles = suggestions
            .Where(suggestion => suggestion.Suggestion is not null)
            .Select(suggestion => suggestion.Suggestion!)
            .ToList();
        var jetonsEditeursDisponibles = ExtraireJetonsDisponibles(suggestionsDisponibles, suggestion => suggestion.Editeur);
        var jetonsTitresDisponibles = ExtraireJetonsDisponibles(suggestionsDisponibles, suggestion => suggestion.Titre);
        var jetonsRecherche = OutilsRechercheTexteLivres.ExtraireJetonsSignificatifs(termeRecherche);

        // Un mot n'est pris pour un nom d'éditeur que s'il n'apparaît dans aucun titre :
        // « l'homme bicentenaire » doit rester une recherche de titre, même si un éditeur contient « homme ».
        var jetonsEditeursRecherches = jetonsRecherche
            .Where(jetonRecherche => !jetonsTitresDisponibles.Any(jetonTitre => OutilsRechercheTexteLivres.CorrespondanceJeton(jetonRecherche, jetonTitre)))
            .Where(jetonRecherche => jetonsEditeursDisponibles.Any(jetonEditeur =>
                OutilsRechercheTexteLivres.CorrespondanceJeton(jetonRecherche, jetonEditeur)))
            .ToArray();

        var suggestionsEvaluees = suggestions
            .Where(suggestion => suggestion.Suggestion is not null)
            .Select(suggestion =>
            {
                var suggestionLivre = suggestion.Suggestion!;
                var evaluation = EvaluerSuggestion(
                    suggestionLivre,
                    termeRecherche,
                    languePrioritaire,
                    jetonsEditeursRecherches);
                return new ResultatSuggestionEvaluee(
                    suggestionLivre,
                    evaluation,
                    evaluation.Score + suggestion.ScoreFournisseur);
            })
            .Where(resultat => resultat.Score >= ScoreMinimum)
            .GroupBy(resultat => ConstruireCleSuggestion(resultat.Suggestion))
            .Select(groupe =>
            {
                var meilleur = groupe.OrderByDescending(resultat => resultat.Score).First();
                return meilleur with
                {
                    Suggestion = AssistantFusionSuggestionsLivres.CompleterDepuisDoublons(
                        meilleur.Suggestion,
                        groupe.Select(resultat => resultat.Suggestion)),
                };
            })
            .OrderByDescending(resultat => resultat.Score)
            .ToList();

        var suggestionsClassees = suggestionsEvaluees
            .Take(nombreMax)
            .Select(resultat => resultat.Suggestion)
            .ToList();

        estConfiant = EstSuggestionConfiance(suggestionsEvaluees, termeRecherche);
        return suggestionsClassees;
    }

    public static IEnumerable<string> ConstruireVariantesRecherche(string terme, bool estRechercheParIsbn, bool autoriserVariantes)
    {
        yield return terme;
        if (estRechercheParIsbn || !autoriserVariantes)
        {
            yield break;
        }

        var jetons = OutilsRechercheTexteLivres.ExtraireJetons(terme);
        if (jetons.Length >= 3 && jetons[^1].Length >= 5)
        {
            yield return string.Join(' ', jetons[..^1]);
        }

        var correspondance = Regex.Match(terme, @"^(?<base>.+?)\s+(?:(?:tome|volume|book)\s*)?(?<numero>\d{1,3})$", RegexOptions.IgnoreCase | RegexOptions.NonBacktracking, TimeSpan.FromMilliseconds(100));
        if (!correspondance.Success)
        {
            yield break;
        }

        var baseRecherche = correspondance.Groups["base"].Value.Trim();
        var numero = correspondance.Groups["numero"].Value;
        yield return $"{baseRecherche} tome {numero}";
        yield return $"{baseRecherche} volume {numero}";
    }

    private static EvaluationSuggestion EvaluerSuggestion(
        SuggestionLivreDto suggestion,
        string termeRecherche,
        string? languePrioritaire,
        IReadOnlyList<string> jetonsEditeursRecherches)
    {
        var score = 10;
        var jetonsRecherche = OutilsRechercheTexteLivres.ExtraireJetonsSignificatifs(termeRecherche);
        var champs = new[]
        {
            suggestion.Titre,
            suggestion.AuteurTexte,
            suggestion.Editeur,
            suggestion.EditionNom,
            suggestion.Tome,
        };

        var couvertures = jetonsRecherche.Count(jeton =>
            EstMotLangue(jeton)
                ? CorrespondanceLangue(jeton, suggestion.Langue)
                : champs.Any(champ => OutilsRechercheTexteLivres.ExtraireJetons(champ)
                    .Any(valeur => OutilsRechercheTexteLivres.CorrespondanceJeton(jeton, valeur))));

        score += CalculerScoreChamp(suggestion.Titre, jetonsRecherche, 70);
        score += CalculerScoreTitreComplet(suggestion.Titre, suggestion.AuteurTexte, jetonsRecherche);
        score += CalculerScoreChamp(suggestion.AuteurTexte, jetonsRecherche, 45);
        score += CalculerScoreChampSecondaire(suggestion.Editeur, jetonsRecherche, jetonsEditeursRecherches, 180);
        score += CalculerScoreChampSecondaire(suggestion.EditionNom, jetonsRecherche, jetonsEditeursRecherches, 90);
        score += CalculerScoreChamp(suggestion.Tome, jetonsRecherche, 110);

        var editeurCorrespond = CalculerCorrespondances(
            suggestion.Editeur,
            jetonsEditeursRecherches);
        if (jetonsEditeursRecherches.Count > 0 && editeurCorrespond == 0)
        {
            score -= 180;
        }

        if (couvertures == jetonsRecherche.Length && jetonsRecherche.Length > 0)
        {
            score += 80;
        }
        else if (jetonsRecherche.Length > 0)
        {
            score -= (jetonsRecherche.Length - couvertures) * 55;
        }

        var langueDemandee = jetonsRecherche.FirstOrDefault(EstMotLangue);
        if (!string.IsNullOrWhiteSpace(langueDemandee))
        {
            score += CorrespondanceLangue(langueDemandee, suggestion.Langue) ? 160 : -160;
        }
        else if (EstLangue(suggestion.Langue, languePrioritaire))
        {
            score += 95;
        }
        else if (!string.IsNullOrWhiteSpace(suggestion.Langue)
            && string.Equals(languePrioritaire?.Trim(), "fr", StringComparison.OrdinalIgnoreCase))
        {
            score -= 35;
        }

        if (!string.IsNullOrWhiteSpace(suggestion.Isbn)) score += 30;
        if (!string.IsNullOrWhiteSpace(suggestion.ImageUrl)) score += 14;
        if (!string.IsNullOrWhiteSpace(suggestion.Editeur)) score += 8;
        if (suggestion.DatePublication.HasValue) score += 8;

        // Les fiches de lecture et analyses reprennent le titre de l'œuvre : elles passent après le livre lui-même.
        string[] motsEtudes = ["fiche de lecture", "analyse de l", "resume complet", "etude sur"];
        if (ContientMotClef(suggestion.Titre, motsEtudes) && !ContientMotClef(termeRecherche, motsEtudes)) score -= 150;

        var numeroTome = ExtraireNumeroTome(termeRecherche);
        if (!string.IsNullOrWhiteSpace(numeroTome))
        {
            if (suggestion.Tome?.Contains(numeroTome, StringComparison.OrdinalIgnoreCase) == true
                || suggestion.Titre.Contains(numeroTome, StringComparison.OrdinalIgnoreCase))
            {
                score += 130;
            }

            if (ContientMotClef(suggestion.Titre, "intégrale", "integrale", "coffret", "box", "complete"))
            {
                score -= 110;
            }
        }

        return new EvaluationSuggestion(score, couvertures, jetonsRecherche.Length);
    }

    private static int CalculerScoreChamp(string? valeur, IReadOnlyList<string> jetonsRecherche, int poids)
    {
        var jetonsValeur = OutilsRechercheTexteLivres.ExtraireJetons(valeur);
        if (jetonsRecherche.Count == 0 || jetonsValeur.Length == 0)
        {
            return 0;
        }

        var correspondances = jetonsRecherche.Count(jetonRecherche =>
            jetonsValeur.Any(jetonValeur => OutilsRechercheTexteLivres.CorrespondanceJeton(jetonRecherche, jetonValeur)));

        return (int)Math.Round(poids * correspondances / (double)jetonsRecherche.Count);
    }

    // Tous les mots cherchés se retrouvent dans le titre ou l'auteur : bonus, renforcé si le titre commence
    // par les mots qui le concernent (« les fourmis werber » favorise « Les Fourmis » plutôt qu'« Étude sur Bernard Werber, Les fourmis »).
    private static int CalculerScoreTitreComplet(string titre, string? auteur, IReadOnlyList<string> jetonsRecherche)
    {
        var jetonsTitre = OutilsRechercheTexteLivres.ExtraireJetonsSignificatifs(titre);
        var jetonsAuteur = OutilsRechercheTexteLivres.ExtraireJetons(auteur);
        var jetonsDansTitre = jetonsRecherche
            .Where(jeton => jetonsTitre.Any(valeur => OutilsRechercheTexteLivres.CorrespondanceJeton(jeton, valeur)))
            .ToArray();
        var tousCouverts = jetonsRecherche.All(jeton =>
            jetonsDansTitre.Contains(jeton) || jetonsAuteur.Any(valeur => OutilsRechercheTexteLivres.CorrespondanceJeton(jeton, valeur)));

        if (jetonsDansTitre.Length == 0 || !tousCouverts)
        {
            return 0;
        }

        var score = jetonsDansTitre.Length == jetonsRecherche.Count ? 180 : 120;
        var debutTitre = jetonsTitre.Take(jetonsDansTitre.Length).ToArray();
        if (debutTitre.Zip(jetonsDansTitre).All(paire => OutilsRechercheTexteLivres.CorrespondanceJeton(paire.Second, paire.First)))
        {
            score += 60;
            score += jetonsTitre.Length == jetonsDansTitre.Length ? 40 : 0;
        }

        return score;
    }

    // L'éditeur et la collection ne comptent fortement que pour les mots identifiés comme tels ;
    // les autres mots qui y apparaissent par hasard ne rapportent qu'un petit bonus.
    private static int CalculerScoreChampSecondaire(
        string? valeur,
        IReadOnlyList<string> jetonsRecherche,
        IReadOnlyList<string> jetonsEditeursRecherches,
        int poids)
    {
        return jetonsEditeursRecherches.Count > 0
            ? CalculerScoreChamp(valeur, jetonsEditeursRecherches, poids)
            : CalculerScoreChamp(valeur, jetonsRecherche, 15);
    }

    private static string[] ExtraireJetonsDisponibles(
        IEnumerable<SuggestionLivreDto> suggestions,
        Func<SuggestionLivreDto, string?> champ)
    {
        return suggestions
            .SelectMany(suggestion => OutilsRechercheTexteLivres.ExtraireJetons(champ(suggestion)))
            .Distinct(StringComparer.Ordinal)
            .ToArray();
    }

    private static int CalculerCorrespondances(string? valeur, IReadOnlyList<string> jetonsRecherche)
    {
        var jetonsValeur = OutilsRechercheTexteLivres.ExtraireJetons(valeur);
        return jetonsRecherche.Count(jetonRecherche =>
            jetonsValeur.Any(jetonValeur => OutilsRechercheTexteLivres.CorrespondanceJeton(jetonRecherche, jetonValeur)));
    }

    private static bool EstLangue(string? langue, string? languePrioritaire)
    {
        return !string.IsNullOrWhiteSpace(langue)
            && !string.IsNullOrWhiteSpace(languePrioritaire)
            && (langue.Equals(languePrioritaire, StringComparison.OrdinalIgnoreCase)
                || (languePrioritaire.Equals("fr", StringComparison.OrdinalIgnoreCase)
                    && (langue.Equals("fra", StringComparison.OrdinalIgnoreCase)
                        || langue.Equals("fre", StringComparison.OrdinalIgnoreCase)
                || langue.StartsWith("fr-", StringComparison.OrdinalIgnoreCase))));
    }

    private static bool EstMotLangue(string valeur)
    {
        return valeur is "francais" or "francaise" or "français" or "française"
            or "anglais" or "anglaise" or "english" or "french";
    }

    private static bool CorrespondanceLangue(string terme, string? langue)
    {
        if (string.IsNullOrWhiteSpace(langue))
        {
            return false;
        }

        var langueNormalisee = OutilsRechercheTexteLivres.NormaliserTexte(langue);
        var demandeFrancaise = terme is "francais" or "francaise" or "français" or "française" or "french";

        return demandeFrancaise
            ? langueNormalisee is "fr" or "fra" or "fre" || langueNormalisee.StartsWith("fr-", StringComparison.Ordinal)
            : langueNormalisee is "en" or "eng" || langueNormalisee.StartsWith("en-", StringComparison.Ordinal);
    }

    private static bool EstSuggestionConfiance(
        IReadOnlyList<ResultatSuggestionEvaluee> suggestionsClassees,
        string termeRecherche)
    {
        if (ValidationIsbn.EstValide(ValidationIsbn.Normaliser(termeRecherche)))
        {
            return suggestionsClassees.Count > 0;
        }

        if (suggestionsClassees.Count == 0)
        {
            return false;
        }

        var premiere = suggestionsClassees[0];
        var ecart = suggestionsClassees.Count == 1
            ? EcartMinimumConfiance
            : premiere.Score - suggestionsClassees[1].Score;

        return premiere.Score >= ScoreMinimumConfiance
            && premiere.Evaluation.NombreJetons > 0
            && premiere.Evaluation.NombreJetons == premiere.Evaluation.NombreJetonsCouverts
            && ecart >= EcartMinimumConfiance;
    }

    private static string? ExtraireNumeroTome(string valeur)
    {
        var correspondance = Regex.Match(valeur, @"(?:tome|volume|book)?\s*(?<numero>\d{1,3})$", RegexOptions.IgnoreCase | RegexOptions.NonBacktracking, TimeSpan.FromMilliseconds(100));
        return correspondance.Success ? correspondance.Groups["numero"].Value : null;
    }

    private static bool ContientMotClef(string valeur, params string[] mots)
    {
        var valeurNormalisee = OutilsRechercheTexteLivres.NormaliserTexte(valeur);
        return mots.Any(mot => valeurNormalisee.Contains(mot, StringComparison.Ordinal));
    }

    private static string ConstruireCleSuggestion(SuggestionLivreDto suggestion)
    {
        if (!string.IsNullOrWhiteSpace(suggestion.Isbn))
        {
            return $"isbn:{ValidationIsbn.Normaliser(suggestion.Isbn)}";
        }

        return $"texte:{OutilsRechercheTexteLivres.NormaliserTexte(suggestion.Titre)}|{OutilsRechercheTexteLivres.NormaliserTexte(suggestion.AuteurTexte)}";
    }

    private sealed record EvaluationSuggestion(int Score, int NombreJetonsCouverts, int NombreJetons);
    private sealed record ResultatSuggestionEvaluee(
        SuggestionLivreDto Suggestion,
        EvaluationSuggestion Evaluation,
        int Score);
}

public sealed record SuggestionAvecScore(SuggestionLivreDto? Suggestion, int ScoreFournisseur);
