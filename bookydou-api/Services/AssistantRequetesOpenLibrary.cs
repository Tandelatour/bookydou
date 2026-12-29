using Bookydou.Api.Validations;

namespace Bookydou.Api.Services;

// Demandes de livres à Open Library, et choix de l'édition française de chaque œuvre.
internal static class AssistantRequetesOpenLibrary
{
    private const int NombreMaxOeuvres = 40;
    private const int NombreMaxOeuvresAvecEdition = 12;

    // Sans les champs « key », Open Library renvoie des éditions vides ; « lang=fr » choisit l'édition française.
    private const string Champs = "key,title,author_name,cover_i,first_publish_year,isbn,publisher,series_name,language,"
        + "edition_count,readinglog_count,ratings_count";
    private const string FiltreEditeurs = "publisher:(gallimard OR folio OR poche OR pocket OR lu OR flammarion OR hachette OR michel"
        + " OR seuil OR points OR actes OR denoël OR bragelonne OR milady OR laffont OR lattes OR grasset OR plon OR dargaud OR dupuis OR casterman OR glénat OR delcourt)";
    private const string ChampsEdition = ",editions,editions.key,editions.title,editions.language,editions.isbn,editions.publisher,editions.cover_i";

    public static string ConstruireUrlRecherche(string termeRecherche, bool estRechercheParIsbn, int nombreMax)
    {
        var requete = estRechercheParIsbn ? $"isbn:{ValidationIsbn.Normaliser(termeRecherche)}" : termeRecherche;
        return ConstruireUrl(requete, Champs, Math.Clamp(nombreMax * 2, 10, NombreMaxOeuvres));
    }

    // Retrouver l'édition française est lent : ce n'est demandé que pour les premières œuvres, à part. Citer les grands
    // éditeurs fait choisir l'édition vendue en librairie plutôt qu'une impression à la demande.
    public static string ConstruireUrlEditionsFrancaises(string termeRecherche, int nombreMax)
    {
        return ConstruireUrl($"{termeRecherche} {FiltreEditeurs}", Champs + ChampsEdition, Math.Min(nombreMax, NombreMaxOeuvresAvecEdition));
    }

    private static string ConstruireUrl(string requete, string champs, int limite)
    {
        return $"https://openlibrary.org/search.json?q={Uri.EscapeDataString(requete)}&lang=fr&limit={limite}&fields={Uri.EscapeDataString(champs)}";
    }

    // « Harry Potter and the Goblet of Fire » devient « Harry Potter et la coupe de feu », avec l'ISBN et l'éditeur français.
    public static OpenLibraryDocument ChoisirEditionFrancaise(OpenLibraryDocument document)
    {
        var edition = document.Editions?.Docs?.FirstOrDefault(element => element.Language?.Contains("fre") == true);
        if (edition is null || string.IsNullOrWhiteSpace(edition.Title))
        {
            return document;
        }

        // Sans ISBN, l'éditeur n'est pas repris : il ne correspondrait pas à l'ISBN trouvé ailleurs.
        var aUnIsbn = edition.Isbn is { Count: > 0 };
        return document with
        {
            // Certaines éditions ajoutent des mentions au titre de l'œuvre (« 1984 (Illustré et Annoté) »).
            Title = OutilsRechercheTexteLivres.CorrespondanceNormalisee(edition.Title, OutilsRechercheTexteLivres.NormaliserTexte(document.Title))
                ? document.Title
                : edition.Title,
            Isbn = aUnIsbn ? edition.Isbn : document.Isbn?.Where(isbn => isbn.StartsWith("9782", StringComparison.Ordinal)).ToList(),
            Publisher = aUnIsbn ? edition.Publisher : null,
            CoverId = edition.CoverId ?? document.CoverId,
            Language = ["fre"],
            EstEditionChoisie = true,
        };
    }
}
