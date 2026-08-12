using Bookydou.Api.Dtos;
using Bookydou.Api.Validations;

namespace Bookydou.Api.Services;

internal static class AssistantDocumentOpenLibrary
{
    public static int CalculerScore(OpenLibraryDocument document, string termeRecherche, bool estRechercheParIsbn)
    {
        var score = 0;

        if (estRechercheParIsbn && ContientIsbnExact(document.Isbn, termeRecherche))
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
            score += CalculerPertinenceTexte(document, termeRecherche);
        }

        return score;
    }

    public static CreerLivreDto? MapperLivre(
        string termeRecherche,
        bool estRechercheParIsbn,
        OpenLibraryDocument document)
    {
        var isbn = estRechercheParIsbn
            ? ValidationIsbn.Normaliser(termeRecherche)
            : ChoisirIsbn(document.Isbn);

        if (string.IsNullOrWhiteSpace(isbn)
            || string.IsNullOrWhiteSpace(document.Title)
            || document.AuthorName?.Any(auteur => !string.IsNullOrWhiteSpace(auteur)) != true)
        {
            return null;
        }

        var auteurs = string.Join(
            ", ",
            document.AuthorName
                .Where(auteur => !string.IsNullOrWhiteSpace(auteur))
                .Select(auteur => auteur.Trim()));

        return new CreerLivreDto
        {
            Isbn = isbn,
            Titre = LimiterLongueur(document.Title, 255) ?? document.Title.Trim(),
            AuteurTexte = LimiterLongueur(auteurs, 255) ?? auteurs.Trim(),
            Editeur = LimiterLongueur(document.Publisher?.FirstOrDefault(), 255),
            ImageUrl = ConstruireUrlImage(document),
            DatePublication = ParserDatePublication(document.FirstPublishYear),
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

    private static bool ContientIsbnExact(IEnumerable<string>? isbns, string termeRecherche)
    {
        var isbnNormalise = ValidationIsbn.Normaliser(termeRecherche);

        return isbns?.Any(isbn => ValidationIsbn.Normaliser(isbn) == isbnNormalise) == true;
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
