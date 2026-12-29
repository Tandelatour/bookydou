using System.Text.RegularExpressions;
using Bookydou.Api.Dtos;
using Bookydou.Api.Validations;

namespace Bookydou.Api.Services;

internal static class AssistantDocumentOpenLibrary
{
    private static readonly Regex ExpressionTome = new(
        @"(?ix)\b(?<tome>(?:tome|vol(?:\.|ume)?|volume|book|part(?:ie)?)\s*(?:n[o°]\s*)?(?:\d{1,4}|[ivxlcdm]{1,8}))\b",
        RegexOptions.Compiled | RegexOptions.NonBacktracking,
        TimeSpan.FromMilliseconds(100));

    private static readonly Regex ExpressionNumeroSerie = new(
        @"(?ix)^.+?(?:\s*[;,#]\s*)(?<numero>\d{1,4}|[ivxlcdm]{1,8})$",
        RegexOptions.Compiled | RegexOptions.NonBacktracking,
        TimeSpan.FromMilliseconds(100));

    public static int CalculerScore(OpenLibraryDocument document, string termeRecherche, bool estRechercheParIsbn)
    {
        var score = 0;
        var tomeRecherche = ExtraireNumeroTome(termeRecherche);
        var tomeDocument = ExtraireTome(document.Title, document.SeriesName);

        if (estRechercheParIsbn && ContientIsbnExact(document, termeRecherche))
        {
            score += 120;
        }

        if (!string.IsNullOrWhiteSpace(document.Title))
        {
            score += 18;
        }

        if (document.AuthorName?.Any(auteur => !string.IsNullOrWhiteSpace(auteur)) == true)
        {
            score += 15;
        }

        if (ChoisirIsbn(document.Isbn) is not null)
        {
            score += 15;
        }

        if (document.CoverId.HasValue)
        {
            score += 12;
        }

        if (document.FirstPublishYear.HasValue)
        {
            score += 6;
        }

        if (!estRechercheParIsbn)
        {
            var pertinenceTexte = CalculerPertinenceTexte(document, termeRecherche);

            if (pertinenceTexte <= 0)
            {
                return 0;
            }

            if (!string.IsNullOrWhiteSpace(tomeRecherche))
            {
                if (string.Equals(tomeDocument, tomeRecherche, StringComparison.OrdinalIgnoreCase))
                {
                    score += 120;
                }
                else if (string.IsNullOrWhiteSpace(tomeDocument))
                {
                    score += 12;
                }
                else
                {
                    return 0;
                }
            }

            score += pertinenceTexte;
        }

        return score;
    }

    public static SuggestionLivreDto? MapperLivre(
        string termeRecherche,
        bool estRechercheParIsbn,
        OpenLibraryDocument document)
    {
        var isbn = estRechercheParIsbn
            ? ValidationIsbn.Normaliser(termeRecherche)
            : ChoisirIsbn(document.Isbn);

        if (string.IsNullOrWhiteSpace(document.Title)
            || document.AuthorName?.Any(auteur => !string.IsNullOrWhiteSpace(auteur)) != true)
        {
            return null;
        }

        var auteurs = string.Join(
            ", ",
            document.AuthorName
                .Where(auteur => !string.IsNullOrWhiteSpace(auteur))
                .Select(auteur => auteur.Trim()));

        return new SuggestionLivreDto
        {
            Isbn = isbn,
            Titre = LimiterLongueur(document.Title, 255) ?? document.Title.Trim(),
            AuteurTexte = LimiterLongueur(auteurs, 255) ?? auteurs.Trim(),
            // Une œuvre réunit les éditeurs de toutes ses éditions : le premier n'est pas forcément celui de cet ISBN.
            Editeur = estRechercheParIsbn || document.EstEditionChoisie || document.Publisher?.Count == 1
                ? LimiterLongueur(document.Publisher?.FirstOrDefault(), 255)
                : null,
            Tome = LimiterLongueur(ExtraireTome(document.Title, document.SeriesName), 120),
            ImageUrl = ConstruireUrlImage(document),
            DatePublication = ParserDatePublication(document.FirstPublishYear),
            Langue = document.Language?.FirstOrDefault(),
        };
    }

    private static int CalculerPertinenceTexte(OpenLibraryDocument document, string termeRecherche)
    {
        var termeNormalise = OutilsRechercheTexteLivres.NormaliserTexte(termeRecherche);
        var termeCompact = OutilsRechercheTexteLivres.NormaliserCompact(termeRecherche);
        var jetons = OutilsRechercheTexteLivres.ExtraireJetons(termeRecherche);
        var titre = document.Title ?? string.Empty;
        var auteurs = string.Join(" ", document.AuthorName ?? []);
        var series = string.Join(" ", document.SeriesName ?? []);
        var score = 0;

        if (termeNormalise.Length == 0)
        {
            return score;
        }

        score += OutilsRechercheTexteLivres.CompterJetonsCorrespondants(titre, jetons) * 24;
        score += OutilsRechercheTexteLivres.CompterJetonsCorrespondants(series, jetons) * 16;
        score += OutilsRechercheTexteLivres.CompterJetonsCorrespondants(auteurs, jetons) * 12;

        if (OutilsRechercheTexteLivres.CorrespondanceNormalisee(titre, termeNormalise))
        {
            score += 30;
        }

        if (OutilsRechercheTexteLivres.CorrespondanceCompacte(titre, termeCompact))
        {
            score += 26;
        }

        if (OutilsRechercheTexteLivres.CorrespondanceNormalisee(series, termeNormalise))
        {
            score += 20;
        }

        if (OutilsRechercheTexteLivres.CorrespondanceNormalisee(auteurs, termeNormalise))
        {
            score += 14;
        }

        return score;
    }

    public static bool ContientIsbnExact(OpenLibraryDocument document, string termeRecherche)
    {
        var isbnNormalise = ValidationIsbn.Normaliser(termeRecherche);

        return document.Isbn?.Any(isbn => ValidationIsbn.Normaliser(isbn) == isbnNormalise) == true;
    }

    private static string? ChoisirIsbn(IEnumerable<string>? isbns)
    {
        var isbn13 = isbns?
            .Select(ValidationIsbn.Normaliser)
            .FirstOrDefault(isbn => isbn.Length == 13 && ValidationIsbn.EstValide(isbn));

        if (!string.IsNullOrWhiteSpace(isbn13))
        {
            return isbn13;
        }

        return isbns?
            .Select(ValidationIsbn.Normaliser)
            .FirstOrDefault(isbn => isbn.Length == 10 && ValidationIsbn.EstValide(isbn));
    }

    private static string? ConstruireUrlImage(OpenLibraryDocument document)
    {
        if (document.CoverId.HasValue)
        {
            return $"https://covers.openlibrary.org/b/id/{document.CoverId.Value}-L.jpg?default=false";
        }

        var isbn = ChoisirIsbn(document.Isbn);

        return string.IsNullOrWhiteSpace(isbn)
            ? null
            : $"https://covers.openlibrary.org/b/isbn/{isbn}-L.jpg?default=false";
    }

    private static DateTime? ParserDatePublication(int? annee)
    {
        if (!annee.HasValue || annee.Value is < 1000 or > 9999)
        {
            return null;
        }

        return new DateTime(annee.Value, 1, 1, 0, 0, 0, DateTimeKind.Utc);
    }

    private static string? ExtraireTome(string? titre, IEnumerable<string>? seriesNames)
    {
        var tomeTitre = ExtraireTomeDepuisTexte(titre);

        if (!string.IsNullOrWhiteSpace(tomeTitre))
        {
            return tomeTitre;
        }

        if (seriesNames is null)
        {
            return null;
        }

        foreach (var serie in seriesNames)
        {
            var tomeSerie = ExtraireTomeDepuisTexte(serie);

            if (!string.IsNullOrWhiteSpace(tomeSerie))
            {
                return tomeSerie;
            }
        }

        return null;
    }

    private static string? ExtraireTomeDepuisTexte(string? valeur)
    {
        if (string.IsNullOrWhiteSpace(valeur))
        {
            return null;
        }

        var texteNettoye = valeur.Trim();
        var correspondanceTome = ExpressionTome.Match(texteNettoye);

        if (correspondanceTome.Success)
        {
            return NettoyerTome(correspondanceTome.Groups["tome"].Value);
        }

        var correspondanceNumero = ExpressionNumeroSerie.Match(texteNettoye);

        return correspondanceNumero.Success
            ? $"Tome {correspondanceNumero.Groups["numero"].Value.Trim()}"
            : null;
    }

    private static string? NettoyerTome(string? valeur)
    {
        if (string.IsNullOrWhiteSpace(valeur))
        {
            return null;
        }

        return Regex.Replace(valeur.Trim(), @"\s+", " ", RegexOptions.NonBacktracking, TimeSpan.FromMilliseconds(100));
    }

    private static string? ExtraireNumeroTome(string? valeur)
    {
        var tome = ExtraireTomeDepuisTexte(valeur);

        if (string.IsNullOrWhiteSpace(tome))
        {
            return null;
        }

        var correspondance = Regex.Match(tome, @"(?ix)(\d{1,4}|[ivxlcdm]{1,8})$", RegexOptions.NonBacktracking, TimeSpan.FromMilliseconds(100));

        return correspondance.Success
            ? correspondance.Groups[1].Value.Trim().ToUpperInvariant()
            : null;
    }

    private static string? LimiterLongueur(string? valeur, int longueurMax)
    {
        if (string.IsNullOrWhiteSpace(valeur))
        {
            return null;
        }

        var texte = valeur.Trim();

        return texte.Length <= longueurMax
            ? texte
            : texte[..longueurMax];
    }
}
