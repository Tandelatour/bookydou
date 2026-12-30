using System.Globalization;
using System.Net;
using System.Text.RegularExpressions;
using System.Xml;
using System.Xml.Linq;
using Bookydou.Api.Dtos;
using Bookydou.Api.Validations;
using Microsoft.Extensions.Caching.Memory;

namespace Bookydou.Api.Services;

// Tomes d'une série dans le catalogue de la BnF, lus dans les notices détaillées (UNIMARC) : elles donnent le nom exact
// de la série et le numéro du tome, même quand le titre de l'album ne les dit pas (« Génie civil » est le tome 9 de « Léonard »).
public sealed class ServiceRechercheSeriesBnf
{
    // La BnF met parfois plus de trente secondes à répondre : la demande continue en arrière-plan après l'attente du lecteur,
    // et la recherche suivante trouve la réponse prête.
    private static readonly TimeSpan DelaiMaxRequete = TimeSpan.FromSeconds(75);
    private static readonly TimeSpan DelaiAttente = TimeSpan.FromSeconds(8);
    private static readonly SemaphoreSlim DemandesSimultanees = new(3);
    private const int NombreMaxEssais = 3;
    private static readonly TimeSpan PauseApresRefus = TimeSpan.FromSeconds(4);
    private static readonly TimeSpan DureeMemorisation = TimeSpan.FromHours(12);
    // La BnF met plus de temps à répondre quand on lui demande beaucoup de notices : mieux vaut de petites pages en parallèle.
    private const int NombreNoticesParPage = 40;
    private const int NombreNumerosParDemande = 6;
    private const string FiltreLivresFrancais = " and bib.language any \"fre\" and bib.doctype any \"a\"";
    private const int NombrePagesParLot = 5;
    // Ces éditions regroupent ou redécoupent les tomes : leur numéro n'est pas celui de la série.
    private static readonly string[] MentionsNumerotationSpeciale = ["full color", "volume double"];
    private const int NombreMaxLots = 2;
    private static readonly XNamespace NamespaceSr = "http://www.loc.gov/zing/srw/";
    private static readonly XNamespace NamespaceMarc = "info:lc/xmlns/marcxchange-v2";

    private static readonly Regex ExpressionNombreEnLettres = new(
        @":(?<nombre>\S+) :\+[^+]*\+",
        RegexOptions.Compiled | RegexOptions.NonBacktracking,
        TimeSpan.FromMilliseconds(100));

    private readonly HttpClient _httpClient;
    private readonly IMemoryCache _memoire;

    public ServiceRechercheSeriesBnf(HttpClient httpClient, IMemoryCache memoire)
    {
        _memoire = memoire;
        _httpClient = httpClient;
    }

    // Première page seulement, sans auteur : suffit pour reconnaître la série.
    internal Task<ResultatTomes> RechercherApercuAsync(string nomSerie, CancellationToken cancellationToken)
    {
        return RechercherAsync(nomSerie, [], 0, 1, 1, cancellationToken);
    }

    // Avec les auteurs, un nom de série courant (« Léonard ») ne se noie plus parmi des milliers d'autres livres.
    internal Task<ResultatTomes> RechercherTomesAsync(string nomSerie, string[] auteurs, CancellationToken cancellationToken)
    {
        return RechercherAsync(nomSerie, auteurs, auteurs.Length == 0 ? 1 : 0, NombrePagesParLot, NombreMaxLots, cancellationToken);
    }

    // Les séries très rééditées dépassent les pages lues, et un album récent d'un autre auteur échappe à la recherche
    // par auteur : les numéros absents sont demandés directement.
    internal async Task<ResultatTomes> RechercherNumerosAsync(string nomSerie, int[] numeros, CancellationToken cancellationToken)
    {
        var mots = ExtraireMots(nomSerie);
        var reponses = await Task.WhenAll(numeros.Chunk(NombreNumerosParDemande).Select(lot => InterrogerAsync(
            $"bib.title all \"{string.Join(' ', mots)}\" and bib.title any \"{string.Join(' ', lot)}\"{FiltreLivresFrancais}",
            1,
            cancellationToken)));
        return new ResultatTomes(
            reponses.OfType<PageNotices>().SelectMany(page => page.Editions).ToList(),
            reponses.All(reponse => reponse is not null));
    }

    private static string[] ExtraireMots(string nomSerie)
    {
        var mots = OutilsRechercheTexteLivres.ExtraireJetonsSignificatifs(nomSerie).Take(8).ToArray();
        return mots.Length > 0 ? mots : OutilsRechercheTexteLivres.ExtraireJetons(nomSerie);
    }

    private async Task<ResultatTomes> RechercherAsync(
        string nomSerie,
        string[] auteurs,
        int premierePage,
        int nombrePages,
        int nombreLots,
        CancellationToken cancellationToken)
    {
        var mots = ExtraireMots(nomSerie);
        if (mots.Length == 0)
        {
            return new ResultatTomes([], true);
        }

        var requete = $"bib.title all \"{string.Join(' ', mots)}\""
            + (auteurs.Length == 0 ? string.Empty : $" and bib.author any \"{string.Join(' ', auteurs)}\"")
            + FiltreLivresFrancais;
        var editions = new List<EditionCatalogue>();
        // La BnF répond par une erreur au-delà de la dernière notice : la première page dit combien il y en a.
        var premiere = await InterrogerAsync(requete, 1, cancellationToken);
        if (premiere is null)
        {
            return new ResultatTomes([], false);
        }

        if (premierePage == 0)
        {
            editions.AddRange(premiere.Editions);
        }

        var nombrePagesUtiles = Math.Min(
            premierePage + (nombrePages * nombreLots),
            (premiere.NombreNotices + NombreNoticesParPage - 1) / NombreNoticesParPage);
        foreach (var lot in Enumerable.Range(1, Math.Max(0, nombrePagesUtiles - 1)).Chunk(nombrePages))
        {
            var reponses = await Task.WhenAll(lot.Select(page =>
                InterrogerAsync(requete, (page * NombreNoticesParPage) + 1, cancellationToken)));
            editions.AddRange(reponses.OfType<PageNotices>().SelectMany(page => page.Editions));
            if (reponses.Any(reponse => reponse is null))
            {
                return new ResultatTomes(editions, false);
            }
        }

        return new ResultatTomes(editions, true);
    }

    // Renvoie null si la BnF n'a pas encore répondu. Une page déjà reçue ou en route n'est jamais redemandée.
    private async Task<PageNotices?> InterrogerAsync(string requete, int premiereNotice, CancellationToken cancellationToken)
    {
        var cleMemoire = $"series-bnf:{premiereNotice}:{requete}";
        Task<PageNotices?> demande;
        lock (DemandesSimultanees)
        {
            if (!_memoire.TryGetValue(cleMemoire, out Task<PageNotices?>? demandeEnCours) || demandeEnCours is null
                || (demandeEnCours.IsCompletedSuccessfully && demandeEnCours.Result is null))
            {
                demandeEnCours = TelechargerAsync(requete, premiereNotice);
                _memoire.Set(cleMemoire, demandeEnCours, DureeMemorisation);
            }

            demande = demandeEnCours;
        }

        try
        {
            return await demande.WaitAsync(DelaiAttente, cancellationToken);
        }
        catch (TimeoutException)
        {
            return null;
        }
    }

    // Volontairement indépendant de la requête du navigateur : la page servira même si celui-ci n'attend plus.
    private async Task<PageNotices?> TelechargerAsync(string requete, int premiereNotice)
    {
        await DemandesSimultanees.WaitAsync();
        try
        {
            using var annulation = new CancellationTokenSource(DelaiMaxRequete);
            var url = $"https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&query={Uri.EscapeDataString(requete)}"
                + $"&startRecord={premiereNotice}&maximumRecords={NombreNoticesParPage}&recordSchema=unimarcxchange";
            using var message = await TelechargerAvecPatienceAsync(url, annulation.Token);
            message.EnsureSuccessStatusCode();
            await using var flux = await message.Content.ReadAsStreamAsync(annulation.Token);
            var reponse = await XDocument.LoadAsync(flux, LoadOptions.None, annulation.Token);
            return new PageNotices(LireEditions(reponse), LireNombreNotices(reponse));
        }
        catch (Exception erreur) when (erreur is HttpRequestException or IOException or XmlException or OperationCanceledException)
        {
            return null;
        }
        finally
        {
            DemandesSimultanees.Release();
        }
    }

    // « Trop de demandes » (429) : la BnF accepte de nouveau après quelques secondes.
    private async Task<HttpResponseMessage> TelechargerAvecPatienceAsync(string url, CancellationToken cancellationToken)
    {
        for (var essai = 1; ; essai++)
        {
            var message = await _httpClient.GetAsync(url, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
            if (message.StatusCode != HttpStatusCode.TooManyRequests || essai == NombreMaxEssais)
            {
                return message;
            }

            message.Dispose();
            await Task.Delay(PauseApresRefus * essai, cancellationToken);
        }
    }

    private static int LireNombreNotices(XDocument reponse)
    {
        var valeur = reponse.Descendants(NamespaceSr + "numberOfRecords").FirstOrDefault()?.Value;
        return int.TryParse(valeur, NumberStyles.None, CultureInfo.InvariantCulture, out var nombre) ? nombre : 0;
    }

    private static List<EditionCatalogue> LireEditions(XDocument reponse)
    {
        return reponse.Descendants(NamespaceMarc + "record").Select(ConstruireEdition).OfType<EditionCatalogue>().ToList();
    }

    private static EditionCatalogue? ConstruireEdition(XElement notice)
    {
        var titre = Champs(notice, "200").FirstOrDefault();
        if (titre is null || Valeurs(titre, "a").Count == 0)
        {
            return null;
        }

        var auteurs = new[] { "700", "701", "702" }
            .SelectMany(etiquette => Champs(notice, etiquette))
            .Select(auteur => $"{Valeurs(auteur, "b").FirstOrDefault()} {Valeurs(auteur, "a").FirstOrDefault()}".Trim())
            .Where(auteur => auteur.Length > 0)
            .Distinct()
            .Take(3)
            .ToList();
        if (auteurs.Count == 0)
        {
            return null;
        }

        var titrePrincipal = Valeurs(titre, "a")[0];
        var estEditionSpeciale = Valeurs(titre, "e").Concat(Valeurs(titre, "i")).Prepend(titrePrincipal)
            .Any(texte => MentionsNumerotationSpeciale.Any(mention => texte.Contains(mention, StringComparison.OrdinalIgnoreCase)));
        var numeroTitre = LireNumero(Valeurs(titre, "h").FirstOrDefault());
        var publication = Champs(notice, "210").Concat(Champs(notice, "214")).FirstOrDefault();
        var livre = new SuggestionLivreDto
        {
            Isbn = Champs(notice, "010").SelectMany(champ => Valeurs(champ, "a")).Where(ValidationIsbn.EstValide).Select(ValidationIsbn.ConvertirEn13).FirstOrDefault(),
            Titre = titrePrincipal,
            AuteurTexte = string.Join(", ", auteurs),
            Editeur = publication is null ? null : MettreMajuscule(Valeurs(publication, "c").FirstOrDefault()),
            DatePublication = LireAnnee(publication is null ? null : Valeurs(publication, "d").FirstOrDefault()),
            Langue = Champs(notice, "101").SelectMany(champ => Valeurs(champ, "a")).FirstOrDefault(),
        };

        if (estEditionSpeciale)
        {
            return null;
        }

        // La série vient du lien vers la notice d'ensemble (461) ou, à défaut, de la mention de collection (225).
        foreach (var champ in Champs(notice, "461").Concat(Champs(notice, "225")))
        {
            var nom = Valeurs(champ, champ.Attribute("tag")!.Value == "461" ? "t" : "a").FirstOrDefault();
            if (nom is not null && LireNumero(Valeurs(champ, "v").FirstOrDefault()) is int numero)
            {
                // « Alors, tout tombe », « Seconde partie » : sans cette précision, deux tomes porteraient le même titre.
                var titreComplet = string.Join(" - ", Valeurs(titre, "h").Take(1).Prepend(titrePrincipal));
                var titreTome = numeroTitre is null ? titreComplet : Valeurs(titre, "i").FirstOrDefault();
                return new EditionCatalogue(livre, Notice: new TitreSerie(NettoyerNom(nom), numero, titreTome, true));
            }
        }

        return numeroTitre is null
            ? new EditionCatalogue(livre)
            : new EditionCatalogue(livre, Notice: new TitreSerie(NettoyerNom(titrePrincipal), numeroTitre.Value, Valeurs(titre, "i").FirstOrDefault(), true));
    }

    private static string? MettreMajuscule(string? texte) => string.IsNullOrEmpty(texte) ? null : char.ToUpper(texte[0], CultureInfo.InvariantCulture) + texte[1..];

    private static string NettoyerNom(string nom) => nom.Trim(' ', '.', ',', ':', ';');

    // « [2] » est un numéro déduit par le catalogueur, souvent propre à une réédition : il n'est pas retenu.
    private static int? LireNumero(string? valeur)
    {
        return valeur is null || valeur.Contains('[', StringComparison.Ordinal) ? null : AssistantTitreSerie.LireNumero(valeur);
    }

    private static DateTime? LireAnnee(string? date)
    {
        var annee = Regex.Match(date ?? string.Empty, @"(1[5-9]|20)\d{2}", RegexOptions.NonBacktracking);
        return annee.Success
            ? new DateTime(int.Parse(annee.Value, CultureInfo.InvariantCulture), 1, 1, 0, 0, 0, DateTimeKind.Utc)
            : null;
    }

    private static IEnumerable<XElement> Champs(XElement notice, string etiquette)
    {
        return notice.Elements(NamespaceMarc + "datafield").Where(champ => champ.Attribute("tag")?.Value == etiquette);
    }

    // Les notices signalent l'article initial par des caractères techniques (« ˆUne ‰aventure ») et répètent
    // les nombres en lettres (« Les :12 :+Douze+ travaux ») : seul le texte lisible est gardé.
    private static string NettoyerTexte(string texte)
    {
        var lisible = string.Concat(texte.Where(caractere => !char.IsControl(caractere) && caractere is not ('ˆ' or '‰')));
        return ExpressionNombreEnLettres.Replace(lisible, "${nombre}").Trim();
    }

    private static List<string> Valeurs(XElement champ, string code)
    {
        return champ.Elements(NamespaceMarc + "subfield")
            .Where(element => element.Attribute("code")?.Value == code)
            .Select(element => NettoyerTexte(element.Value))
            .Where(valeur => valeur.Length > 0)
            .ToList();
    }

    private sealed record PageNotices(IReadOnlyList<EditionCatalogue> Editions, int NombreNotices);
}
