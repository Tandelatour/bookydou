using System.Globalization;
using System.Text.RegularExpressions;
using System.Xml.Linq;
using Bookydou.Api.Dtos;
using Bookydou.Api.Validations;

namespace Bookydou.Api.Services;

public sealed class ServiceRechercheLivresBnf
{
    private static readonly TimeSpan DelaiMaxRequete = TimeSpan.FromSeconds(10);
    private const int NombrePagesSerie = 3;
    private const int NombreNoticesParPageSerie = 200;
    private static readonly XNamespace NamespaceSr = "http://www.loc.gov/zing/srw/";
    private static readonly XNamespace NamespaceDc = "http://purl.org/dc/elements/1.1/";

    private readonly HttpClient _httpClient;

    public ServiceRechercheLivresBnf(HttpClient httpClient)
    {
        _httpClient = httpClient;
    }

    public async Task<ResultatRechercheBnf> RechercherParIsbnAsync(
        string isbn,
        CancellationToken cancellationToken)
    {
        var isbnNormalise = ValidationIsbn.Normaliser(isbn);
        var requete = Uri.EscapeDataString($"bib.isbn all \"{isbnNormalise}\"");
        var url = "https://catalogue.bnf.fr/api/SRU"
            + $"?version=1.2&operation=searchRetrieve&query={requete}"
            + "&maximumRecords=5&recordSchema=dublincore";

        var reponse = await RecupererXmlAsync(url, cancellationToken);
        if (reponse.CodeStatutHttp.HasValue || reponse.Document is null)
        {
            return new ResultatRechercheBnf(
                null,
                new DiagnosticRechercheLivres(
                    "BnF",
                    isbnNormalise,
                    reponse.CodeStatutHttp,
                    reponse.CodeStatutHttp is null,
                    0,
                    0,
                    null));
        }

        var donneesNotices = reponse.Document
            .Descendants(NamespaceSr + "recordData")
            .Elements()
            .Where(element => element.Elements(NamespaceDc + "identifier").Any())
            .ToList();

        var suggestion = donneesNotices
            .Select(notice => ConstruireSuggestion(notice, isbnNormalise))
            .FirstOrDefault(element => element is not null);

        return new ResultatRechercheBnf(
            suggestion,
            new DiagnosticRechercheLivres(
                "BnF",
                isbnNormalise,
                null,
                true,
                donneesNotices.Count,
                suggestion is null ? 0 : 1,
                donneesNotices.Count == 0 ? "NoticeIncomplete" : null));
    }

    // Recherche par mots dans le catalogue de la BnF, limitée aux livres imprimés. La BnF ne trie pas par pertinence :
    // on demande à la fois les titres contenant tous les mots et les notices où chaque mot est dans le titre ou l'auteur,
    // puis le classement de l'application fait le tri.
    public async Task<ResultatRechercheBnfTexte> RechercherParTexteAsync(
        string terme,
        int nombreMax,
        CancellationToken cancellationToken)
    {
        var mots = OutilsRechercheTexteLivres.ExtraireJetonsSignificatifs(terme).Take(6).ToArray();
        var termeNettoye = string.Join(' ', mots);
        if (mots.Length == 0)
        {
            return new ResultatRechercheBnfTexte([], new DiagnosticRechercheLivres("BnF", termeNettoye, null, true, 0, 0, null));
        }

        var nombreNotices = Math.Clamp(nombreMax, 5, 20);
        var requeteTitre = $"bib.title all \"{termeNettoye}\"";
        var requeteTitreOuAuteur = string.Join(" and ", mots.Select(mot => $"(bib.title all \"{mot}\" or bib.author all \"{mot}\")"));
        var reponses = await Task.WhenAll(
            RecupererXmlAsync(ConstruireUrlRecherche(requeteTitre, nombreNotices), cancellationToken),
            RecupererXmlAsync(ConstruireUrlRecherche(requeteTitreOuAuteur, nombreNotices), cancellationToken));

        if (reponses.All(reponse => reponse.CodeStatutHttp.HasValue || reponse.Document is null))
        {
            return new ResultatRechercheBnfTexte(
                [],
                new DiagnosticRechercheLivres("BnF", termeNettoye, reponses[0].CodeStatutHttp, false, 0, 0, null));
        }

        var donneesNotices = reponses
            .Where(reponse => reponse.Document is not null)
            .SelectMany(reponse => reponse.Document!.Descendants(NamespaceSr + "recordData").Elements())
            .ToList();
        var suggestions = donneesNotices
            .Where(EstLivreImprime)
            .Select(notice => ConstruireSuggestion(notice, ChoisirIsbn(Valeurs(notice, "identifier"))))
            .OfType<SuggestionLivreDto>()
            .ToList();

        return new ResultatRechercheBnfTexte(
            suggestions,
            new DiagnosticRechercheLivres("BnF", termeNettoye, null, true, donneesNotices.Count, suggestions.Count, null));
    }

    // Tous les tomes d'une série : la BnF les catalogue sous la forme « Série. numéro, titre du tome ».
    // Une longue série a plusieurs éditions par tome, d'où un grand nombre de notices.
    public async Task<ResultatRechercheBnfTexte> RechercherTomesAsync(string nomSerie, CancellationToken cancellationToken)
    {
        var mots = OutilsRechercheTexteLivres.ExtraireJetonsSignificatifs(nomSerie).Take(8).ToArray();
        if (mots.Length == 0)
        {
            mots = OutilsRechercheTexteLivres.ExtraireJetons(nomSerie);
        }

        var termeNettoye = string.Join(' ', mots);
        if (mots.Length == 0)
        {
            return new ResultatRechercheBnfTexte([], new DiagnosticRechercheLivres("BnF", termeNettoye, null, true, 0, 0, null));
        }

        var requete = string.Join(" and ", mots.Select(mot => $"(bib.title all \"{mot}\" or bib.author all \"{mot}\")"));
        var reponses = await Task.WhenAll(Enumerable.Range(0, NombrePagesSerie).Select(page =>
            RecupererXmlAsync(
                ConstruireUrlRecherche(requete, NombreNoticesParPageSerie, (page * NombreNoticesParPageSerie) + 1),
                cancellationToken)));
        var notices = reponses
            .Where(reponse => reponse.Document is not null)
            .SelectMany(reponse => reponse.Document!.Descendants(NamespaceSr + "recordData").Elements())
            .ToList();
        var suggestions = notices
            .Where(EstLivreImprime)
            .Select(notice => ConstruireSuggestion(notice, ChoisirIsbn(Valeurs(notice, "identifier"))))
            .OfType<SuggestionLivreDto>()
            .ToList();
        var codeErreur = reponses.Select(reponse => reponse.CodeStatutHttp).FirstOrDefault(code => code.HasValue);
        return new ResultatRechercheBnfTexte(
            suggestions,
            new DiagnosticRechercheLivres("BnF", termeNettoye, codeErreur, codeErreur is null, notices.Count, suggestions.Count, null));
    }

    private static string ConstruireUrlRecherche(string requete, int nombreNotices, int premiereNotice = 1)
    {
        return "https://catalogue.bnf.fr/api/SRU"
            + $"?version=1.2&operation=searchRetrieve&query={Uri.EscapeDataString($"({requete}) and bib.doctype any \"a\"")}"
            + $"&startRecord={premiereNotice}&maximumRecords={nombreNotices}&recordSchema=dublincore";
    }

    private static bool EstLivreImprime(XElement notice)
    {
        return Valeurs(notice, "type").Any(type =>
            type.Equals("texte imprimé", StringComparison.OrdinalIgnoreCase)
            || type.Equals("printed text", StringComparison.OrdinalIgnoreCase));
    }

    private static string? ChoisirIsbn(IEnumerable<string> identifiants)
    {
        return identifiants
            .Where(identifiant => identifiant.StartsWith("ISBN", StringComparison.OrdinalIgnoreCase))
            .Select(identifiant => ValidationIsbn.Normaliser(identifiant[4..]))
            .Where(ValidationIsbn.EstValide)
            .OrderByDescending(isbn => isbn.Length)
            .FirstOrDefault();
    }

    private static SuggestionLivreDto? ConstruireSuggestion(XElement notice, string? isbn)
    {
        var identifiants = Valeurs(notice, "identifier");
        if (isbn is not null
            && !identifiants.Any(identifiant => ValidationIsbn.Normaliser(identifiant).Contains(isbn, StringComparison.Ordinal)))
        {
            return null;
        }

        var titre = Valeurs(notice, "title").FirstOrDefault();
        var auteur = Valeurs(notice, "creator").Concat(Valeurs(notice, "contributor")).FirstOrDefault();

        if (string.IsNullOrWhiteSpace(titre) || string.IsNullOrWhiteSpace(auteur))
        {
            return null;
        }

        return new SuggestionLivreDto
        {
            Isbn = isbn,
            Titre = NettoyerTitre(titre),
            AuteurTexte = NettoyerAuteur(auteur),
            Editeur = NettoyerEditeur(Valeurs(notice, "publisher").FirstOrDefault()),
            DatePublication = ParserDate(Valeurs(notice, "date").FirstOrDefault()),
            Langue = Valeurs(notice, "language").FirstOrDefault(),
        };
    }

    private async Task<ResultatXml> RecupererXmlAsync(string url, CancellationToken cancellationToken)
    {
        using var delai = new CancellationTokenSource(DelaiMaxRequete);
        using var annulation = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken, delai.Token);

        try
        {
            using var reponse = await _httpClient.GetAsync(url, annulation.Token);
            if (!reponse.IsSuccessStatusCode)
            {
                return new ResultatXml(null, (int)reponse.StatusCode);
            }

            await using var flux = await reponse.Content.ReadAsStreamAsync(annulation.Token);
            return new ResultatXml(XDocument.Load(flux), null);
        }
        catch (HttpRequestException)
        {
            return new ResultatXml(null, 503);
        }
        catch (OperationCanceledException) when (delai.IsCancellationRequested && !cancellationToken.IsCancellationRequested)
        {
            return new ResultatXml(null, 504);
        }
        catch (OperationCanceledException)
        {
            return new ResultatXml(null, 499);
        }
        catch (Exception)
        {
            return new ResultatXml(null, 502);
        }
    }

    private static List<string> Valeurs(XElement notice, string nomElement)
    {
        return notice
            .Elements(NamespaceDc + nomElement)
            .Select(element => element.Value.Trim())
            .Where(valeur => valeur.Length > 0)
            .ToList();
    }

    private static string NettoyerTitre(string titre)
    {
        var index = titre.IndexOf(" /", StringComparison.Ordinal);
        return (index >= 0 ? titre[..index] : titre).Trim();
    }

    private static string NettoyerAuteur(string auteur)
    {
        var texte = Regex.Replace(auteur, @"\s*\([^)]*\)", string.Empty, RegexOptions.NonBacktracking, TimeSpan.FromMilliseconds(100)).Trim();
        texte = Regex.Replace(texte, @"\s*\.\s*(Auteur|Autrice|Auteur du texte|Autrice du texte).*$", string.Empty, RegexOptions.IgnoreCase | RegexOptions.NonBacktracking, TimeSpan.FromMilliseconds(100)).Trim();
        var virgule = texte.IndexOf(',');
        return virgule > 0
            ? $"{texte[(virgule + 1)..].Trim()} {texte[..virgule].Trim()}"
            : texte;
    }

    private static string? NettoyerEditeur(string? editeur)
    {
        return string.IsNullOrWhiteSpace(editeur)
            ? null
            : Regex.Replace(editeur, @"\s*\([^)]*\)", string.Empty, RegexOptions.NonBacktracking, TimeSpan.FromMilliseconds(100)).Trim();
    }

    private static DateTime? ParserDate(string? date)
    {
        return DateTime.TryParseExact(
            date?.Trim(),
            "yyyy",
            CultureInfo.InvariantCulture,
            DateTimeStyles.AssumeUniversal,
            out var dateAnnee)
            ? dateAnnee
            : null;
    }

    private sealed record ResultatXml(XDocument? Document, int? CodeStatutHttp);
}

public sealed record ResultatRechercheBnf(
    SuggestionLivreDto? Suggestion,
    DiagnosticRechercheLivres Diagnostic);

public sealed record ResultatRechercheBnfTexte(
    IReadOnlyList<SuggestionLivreDto> Suggestions,
    DiagnosticRechercheLivres Diagnostic);
