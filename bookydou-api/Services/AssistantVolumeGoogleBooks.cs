using System.Globalization;
using System.Text.RegularExpressions;
using Bookydou.Api.Dtos;
using Bookydou.Api.Validations;

namespace Bookydou.Api.Services;

internal static class AssistantVolumeGoogleBooks
{
    private static readonly Regex ExpressionTome = new(
        @"(?ix)\b(?<tome>(?:tome|vol(?:\.|ume)?|volume|book|part(?:ie)?)\s*(?:n[o°]\s*)?(?:\d{1,4}|[ivxlcdm]{1,8}))\b",
        RegexOptions.Compiled | RegexOptions.NonBacktracking,
        TimeSpan.FromMilliseconds(100));

    public static int CalculerScore(
        GoogleBooksVolumeInfo volume,
        string termeRecherche,
        bool estRechercheParIsbn,
        string? languePrioritaire)
    {
        var score = 0;
        var tomeRecherche = ExtraireNumeroTome(termeRecherche);
        var tomeVolume = ExtraireNumeroTome(ExtraireTome(volume));

        if (estRechercheParIsbn && ContientIsbnExact(volume.IndustryIdentifiers, termeRecherche))
        {
            score += 120;
        }

        if (!string.IsNullOrWhiteSpace(volume.Title))
        {
            score += 20;
        }

        if (volume.Authors?.Any(auteur => !string.IsNullOrWhiteSpace(auteur)) == true)
        {
            score += 15;
        }

        if (!string.IsNullOrWhiteSpace(volume.Description))
        {
            score += 10;
        }

        if (!string.IsNullOrWhiteSpace(volume.Publisher))
        {
            score += 8;
        }

        if (ParserDatePublication(volume.PublishedDate).HasValue)
        {
            score += 8;
        }

        if (!string.IsNullOrWhiteSpace(ChoisirImage(volume.ImageLinks)))
        {
            score += 12;
        }

        if (!string.IsNullOrWhiteSpace(languePrioritaire)
            && string.Equals(
                volume.Language?.Trim(),
                languePrioritaire.Trim(),
                StringComparison.OrdinalIgnoreCase))
        {
            score += 15;
        }

        if (!estRechercheParIsbn)
        {
            var pertinenceTexte = CalculerPertinenceTexte(volume, termeRecherche);

            if (pertinenceTexte <= 0)
            {
                return 0;
            }

            if (!string.IsNullOrWhiteSpace(tomeRecherche))
            {
                if (string.Equals(tomeVolume, tomeRecherche, StringComparison.OrdinalIgnoreCase))
                {
                    score += 120;
                }
                else if (string.IsNullOrWhiteSpace(tomeVolume))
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
        GoogleBooksVolumeInfo volume)
    {
        var isbn = estRechercheParIsbn
            ? ValidationIsbn.Normaliser(termeRecherche)
            : ChoisirIsbn(volume.IndustryIdentifiers);

        var titre = ConstruireTitre(volume);
        var tome = ExtraireTome(volume);
        var auteurs = string.Join(
            ", ",
            volume.Authors?
                .Where(auteur => !string.IsNullOrWhiteSpace(auteur))
                .Select(auteur => auteur.Trim())
                ?? []);

        if (string.IsNullOrWhiteSpace(titre) || string.IsNullOrWhiteSpace(auteurs))
        {
            return null;
        }

        return new SuggestionLivreDto
        {
            Isbn = isbn,
            Titre = LimiterLongueur(titre, 255),
            AuteurTexte = LimiterLongueur(auteurs, 255),
            Description = NettoyerTexte(volume.Description),
            Editeur = LimiterLongueur(NettoyerTexte(volume.Publisher), 255),
            Tome = LimiterLongueur(tome, 120),
            ImageUrl = LimiterLongueur(ChoisirImage(volume.ImageLinks), 500),
            DatePublication = ParserDatePublication(volume.PublishedDate),
            Langue = volume.Language?.Trim(),
        };
    }

    private static int CalculerPertinenceTexte(GoogleBooksVolumeInfo volume, string termeRecherche)
    {
        var termeNormalise = OutilsRechercheTexteLivres.NormaliserTexte(termeRecherche);
        var termeCompact = OutilsRechercheTexteLivres.NormaliserCompact(termeRecherche);
        var jetons = OutilsRechercheTexteLivres.ExtraireJetons(termeRecherche);
        var titre = ConstruireTitre(volume);
        var score = 0;

        if (termeNormalise.Length == 0)
        {
            return score;
        }

        score += OutilsRechercheTexteLivres.CompterJetonsCorrespondants(titre, jetons) * 22;
        score += OutilsRechercheTexteLivres.CompterJetonsCorrespondants(volume.Subtitle, jetons) * 10;
        score += OutilsRechercheTexteLivres.CompterJetonsCorrespondants(
            string.Join(" ", volume.Authors ?? []),
            jetons) * 12;

        if (OutilsRechercheTexteLivres.CorrespondanceNormalisee(titre, termeNormalise))
        {
            score += 30;
        }

        if (OutilsRechercheTexteLivres.CorrespondanceCompacte(titre, termeCompact))
        {
            score += 24;
        }

        if (OutilsRechercheTexteLivres.CorrespondanceNormalisee(volume.Subtitle, termeNormalise))
        {
            score += 12;
        }

        if (OutilsRechercheTexteLivres.CorrespondanceNormalisee(
            string.Join(" ", volume.Authors ?? []),
            termeNormalise))
        {
            score += 18;
        }

        return score;
    }

    private static string? ChoisirIsbn(IEnumerable<GoogleBooksIndustryIdentifier>? identifiants)
    {
        var isbn13 = identifiants?
            .Select(identifiant => ValidationIsbn.Normaliser(identifiant.Identifier))
            .FirstOrDefault(isbn => isbn.Length == 13 && ValidationIsbn.EstValide(isbn));

        if (!string.IsNullOrWhiteSpace(isbn13))
        {
            return isbn13;
        }

        return identifiants?
            .Select(identifiant => ValidationIsbn.Normaliser(identifiant.Identifier))
            .FirstOrDefault(isbn => isbn.Length == 10 && ValidationIsbn.EstValide(isbn));
    }

    public static bool ContientIsbnExact(
        IEnumerable<GoogleBooksIndustryIdentifier>? identifiants,
        string isbnDemande)
    {
        var isbnNormalise = ValidationIsbn.Normaliser(isbnDemande);

        return identifiants?.Any(identifiant =>
            !string.IsNullOrWhiteSpace(identifiant.Identifier)
            && ValidationIsbn.Normaliser(identifiant.Identifier) == isbnNormalise) == true;
    }

    private static string ConstruireTitre(GoogleBooksVolumeInfo volume)
    {
        var titre = volume.Title?.Trim() ?? string.Empty;
        var sousTitre = volume.Subtitle?.Trim();

        if (string.IsNullOrWhiteSpace(sousTitre))
        {
            return titre;
        }

        if (EstSousTitreDeTomeSimple(sousTitre))
        {
            return string.IsNullOrWhiteSpace(titre)
                ? sousTitre
                : titre;
        }

        if (titre.Contains(sousTitre, StringComparison.OrdinalIgnoreCase))
        {
            return titre;
        }

        return string.IsNullOrWhiteSpace(titre)
            ? sousTitre
            : $"{titre} : {sousTitre}";
    }

    private static string? ExtraireTome(GoogleBooksVolumeInfo volume)
    {
        return ExtraireTomeDepuisTexte(volume.Subtitle)
            ?? ExtraireTomeDepuisTexte(volume.Title);
    }

    private static string? ExtraireTomeDepuisTexte(string? valeur)
    {
        if (string.IsNullOrWhiteSpace(valeur))
        {
            return null;
        }

        var correspondance = ExpressionTome.Match(valeur.Trim());

        return correspondance.Success
            ? NettoyerTome(correspondance.Groups["tome"].Value)
            : null;
    }

    private static bool EstSousTitreDeTomeSimple(string sousTitre)
    {
        var tome = ExtraireTomeDepuisTexte(sousTitre);

        if (string.IsNullOrWhiteSpace(tome))
        {
            return false;
        }

        return NormaliserPourComparaison(sousTitre) == NormaliserPourComparaison(tome);
    }

    private static string NormaliserPourComparaison(string valeur)
    {
        return Regex.Replace(valeur.Trim().ToUpperInvariant(), @"[\s\.\-_:]+", string.Empty, RegexOptions.NonBacktracking, TimeSpan.FromMilliseconds(100));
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
        if (string.IsNullOrWhiteSpace(valeur))
        {
            return null;
        }

        var correspondance = Regex.Match(valeur, @"(?ix)(\d{1,4}|[ivxlcdm]{1,8})$", RegexOptions.NonBacktracking, TimeSpan.FromMilliseconds(100));

        return correspondance.Success
            ? correspondance.Groups[1].Value.Trim().ToUpperInvariant()
            : null;
    }

    private static string? ChoisirImage(GoogleBooksImageLinks? imageLinks)
    {
        var url = imageLinks?.ExtraLarge
            ?? imageLinks?.Large
            ?? imageLinks?.Medium
            ?? imageLinks?.Small
            ?? imageLinks?.Thumbnail
            ?? imageLinks?.SmallThumbnail;

        if (string.IsNullOrWhiteSpace(url))
        {
            return null;
        }

        return url.Trim().Replace("http://", "https://", StringComparison.OrdinalIgnoreCase);
    }

    private static string? NettoyerTexte(string? valeur)
    {
        return string.IsNullOrWhiteSpace(valeur)
            ? null
            : valeur.Trim();
    }

    private static string LimiterLongueur(string? valeur, int longueurMax)
    {
        var texte = valeur?.Trim() ?? string.Empty;

        return texte.Length <= longueurMax
            ? texte
            : texte[..longueurMax];
    }

    private static DateTime? ParserDatePublication(string? valeur)
    {
        if (string.IsNullOrWhiteSpace(valeur))
        {
            return null;
        }

        var valeurNettoyee = valeur.Trim();

        if (DateTime.TryParseExact(
            valeurNettoyee,
            "yyyy-MM-dd",
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out var dateComplete))
        {
            return DateTime.SpecifyKind(dateComplete, DateTimeKind.Utc);
        }

        if (DateTime.TryParseExact(
            valeurNettoyee,
            "yyyy-MM",
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out var dateMois))
        {
            return DateTime.SpecifyKind(dateMois, DateTimeKind.Utc);
        }

        if (DateTime.TryParseExact(
            valeurNettoyee,
            "yyyy",
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out var dateAnnee))
        {
            return DateTime.SpecifyKind(dateAnnee, DateTimeKind.Utc);
        }

        return DateTime.TryParse(
            valeurNettoyee,
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out var dateLibre)
            ? DateTime.SpecifyKind(dateLibre, DateTimeKind.Utc)
            : null;
    }
}
