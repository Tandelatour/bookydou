using System.Globalization;
using Bookydou.Api.Dtos;
using Bookydou.Api.Validations;

namespace Bookydou.Api.Services;

internal static class AssistantVolumeGoogleBooks
{
    public static int CalculerScore(
        GoogleBooksVolumeInfo volume,
        string termeRecherche,
        bool estRechercheParIsbn,
        string? languePrioritaire)
    {
        var score = 0;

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
            score += CalculerPertinenceTexte(volume, termeRecherche);
        }

        return score;
    }

    public static CreerLivreDto? MapperLivre(
        string termeRecherche,
        bool estRechercheParIsbn,
        GoogleBooksVolumeInfo volume)
    {
        var isbn = estRechercheParIsbn
            ? ValidationIsbn.Normaliser(termeRecherche)
            : ChoisirIsbn(volume.IndustryIdentifiers);

        if (string.IsNullOrWhiteSpace(isbn))
        {
            return null;
        }

        var titre = ConstruireTitre(volume);
        var auteurs = string.Join(
            ", ",
            volume.Authors?
                .Where(auteur => !string.IsNullOrWhiteSpace(auteur))
                .Select(auteur => auteur.Trim())
                ?? []);

        return new CreerLivreDto
        {
            Isbn = isbn,
            Titre = LimiterLongueur(titre, 255),
            AuteurTexte = LimiterLongueur(auteurs, 255),
            Description = NettoyerTexte(volume.Description),
            Editeur = LimiterLongueur(NettoyerTexte(volume.Publisher), 255),
            ImageUrl = LimiterLongueur(ChoisirImage(volume.ImageLinks), 500),
            DatePublication = ParserDatePublication(volume.PublishedDate),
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

    private static bool ContientIsbnExact(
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

        if (titre.Contains(sousTitre, StringComparison.OrdinalIgnoreCase))
        {
            return titre;
        }

        return string.IsNullOrWhiteSpace(titre)
            ? sousTitre
            : $"{titre} : {sousTitre}";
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
