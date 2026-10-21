using System.Globalization;
using System.Text.RegularExpressions;
using System.Xml.Linq;
using Bookydou.Api.Dtos;
using Bookydou.Api.Validations;

namespace Bookydou.Api.Services;

public sealed class ServiceRechercheLivresBnf
{
    private static readonly TimeSpan DelaiMaxRequete = TimeSpan.FromSeconds(10);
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

    private static SuggestionLivreDto? ConstruireSuggestion(XElement notice, string isbn)
    {
        var identifiants = Valeurs(notice, "identifier");
        if (!identifiants.Any(identifiant => ValidationIsbn.Normaliser(identifiant).Contains(isbn, StringComparison.Ordinal)))
        {
            return null;
        }

        var titre = Valeurs(notice, "title").FirstOrDefault();
        var auteur = Valeurs(notice, "creator").FirstOrDefault();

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
            ImageUrl = ConstruireUrlImage(identifiants, isbn),
            DatePublication = ParserDate(Valeurs(notice, "date").FirstOrDefault()),
            Langue = Valeurs(notice, "language").FirstOrDefault(),
        };
    }

    private static string ConstruireUrlImage(IReadOnlyCollection<string> identifiants, string isbn)
    {
        var ark = identifiants.FirstOrDefault(identifiant =>
            identifiant.StartsWith("ark:/", StringComparison.OrdinalIgnoreCase));

        return ark is not null
            ? $"https://openapi.bnf.fr/couverture/image/image/recupererImage?idArk={Uri.EscapeDataString(ark)}&couverture=1"
            : $"https://openapi.bnf.fr/couverture/image/image/recupererImage?ISBN={isbn}&couverture=1";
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
