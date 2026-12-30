using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using Bookydou.Api.Dtos;
using Bookydou.Api.Validations;

namespace Bookydou.Api.Services;

// Tomes d'une série dans Open Library, avec leur édition française. Open Library connaît la place de beaucoup
// de romans dans leur série, même quand le titre français ne la dit pas (« Le Messie de Dune » est le tome 2 de « Dune »).
public sealed class ServiceRechercheSeriesOpenLibrary
{
    private static readonly TimeSpan DelaiMaxRequete = TimeSpan.FromSeconds(14);
    private const int NombreOeuvresParPage = 100;
    // Sans les champs « key », Open Library renvoie des éditions vides.
    private const string Champs = "key,title,author_name,series_name,series_position,"
        + "editions,editions.key,editions.title,editions.subtitle,editions.language,editions.isbn,editions.cover_i,editions.publisher,editions.publish_date";

    private readonly HttpClient _httpClient;

    public ServiceRechercheSeriesOpenLibrary(HttpClient httpClient)
    {
        _httpClient = httpClient;
    }

    internal async Task<ResultatTomes> RechercherTomesAsync(string nomSerie, CancellationToken cancellationToken)
    {
        var nom = OutilsRechercheTexteLivres.NormaliserTexte(nomSerie);
        // Beaucoup de BD n'ont pas de langue renseignée : elles sont demandées à part.
        // Open Library ralentit avec le nombre d'œuvres demandées, d'où deux pages en parallèle plutôt qu'une grande.
        var reponses = await Task.WhenAll(
            InterrogerAsync($"{nom} language:fre", 1, cancellationToken),
            InterrogerAsync($"{nom} language:fre", 2, cancellationToken),
            InterrogerAsync($"title:({nom}) -language:*", 1, cancellationToken));
        var oeuvres = reponses.SelectMany(reponse => reponse ?? []).ToList();
        var estComplet = reponses.All(reponse => reponse is not null);

        // Les tomes dont le titre ne reprend pas le nom de la série sont retrouvés par la série elle-même.
        var serieOriginale = ChoisirSerieOriginale(oeuvres, nomSerie);
        if (serieOriginale is not null)
        {
            var complement = await InterrogerAsync($"series_name:\"{serieOriginale}\" language:fre", 1, cancellationToken);
            oeuvres.AddRange(complement ?? []);
            estComplet &= complement is not null;
        }

        return new ResultatTomes(
            oeuvres.Select(oeuvre => ConstruireEdition(oeuvre, serieOriginale)).OfType<EditionCatalogue>().ToList(),
            estComplet);
    }

    // Un nom de série courant ramène trop de livres étrangers à la série : l'auteur permet de retrouver les tomes oubliés.
    internal async Task<ResultatTomes> RechercherParAuteursAsync(string nomSerie, string[] auteurs, CancellationToken cancellationToken)
    {
        var nom = OutilsRechercheTexteLivres.NormaliserTexte(nomSerie);
        var oeuvres = await InterrogerAsync($"title:({nom}) author:({string.Join(" OR ", auteurs)})", 1, cancellationToken);
        return new ResultatTomes(
            (oeuvres ?? []).Select(oeuvre => ConstruireEdition(oeuvre, null)).OfType<EditionCatalogue>().ToList(),
            oeuvres is not null);
    }

    // La série la plus représentée parmi les œuvres dont le titre français ou la série correspond à la recherche.
    private static string? ChoisirSerieOriginale(List<Oeuvre> oeuvres, string nomSerie)
    {
        var cle = AssistantTitreSerie.ConstruireCle(nomSerie);
        return oeuvres
            .Where(oeuvre => LirePosition(oeuvre).HasValue)
            .Where(oeuvre => AssistantTitreSerie.ConstruireCle(oeuvre.SeriesName![0]) == cle
                || $" {AssistantTitreSerie.ConstruireCle(ConstruireTitre(oeuvre))} ".Contains($" {cle} ", StringComparison.Ordinal))
            .GroupBy(oeuvre => oeuvre.SeriesName![0].Replace("\"", string.Empty, StringComparison.Ordinal))
            // Un seul titre qui contient le nom (« Annales du Disque-monde, XIII ») ne désigne pas la série cherchée.
            .Where(groupe => groupe.Count() > 1
                || AssistantTitreSerie.ConstruireCle(groupe.Key) == cle
                || groupe.Any(oeuvre => AssistantTitreSerie.ConstruireCle(ConstruireTitre(oeuvre)) == cle))
            .OrderByDescending(groupe => groupe.Count())
            .Select(groupe => groupe.Key)
            .FirstOrDefault();
    }

    private static EditionCatalogue? ConstruireEdition(Oeuvre oeuvre, string? serieOriginale)
    {
        var edition = oeuvre.Editions?.Docs?.FirstOrDefault();
        var titre = ConstruireTitre(oeuvre);
        if (edition is null
            || string.IsNullOrWhiteSpace(titre)
            || oeuvre.AuthorName is not { Count: > 0 }
            || (edition.Language is { Count: > 0 } && !edition.Language.Contains("fre")))
        {
            return null;
        }

        var isbn = edition.Isbn?.Select(ValidationIsbn.Normaliser)
            .Where(ValidationIsbn.EstValide)
            .OrderByDescending(valeur => valeur.Length)
            .Select(ValidationIsbn.ConvertirEn13)
            .FirstOrDefault();
        var livre = new SuggestionLivreDto
        {
            Isbn = isbn,
            Titre = titre,
            AuteurTexte = string.Join(", ", oeuvre.AuthorName.Take(3)),
            Editeur = edition.Publisher?.FirstOrDefault(),
            ImageUrl = edition.CoverId is > 0 ? $"https://covers.openlibrary.org/b/id/{edition.CoverId}-L.jpg?default=false" : null,
            DatePublication = LireAnnee(edition.PublishDate?.FirstOrDefault()),
            Langue = edition.Language?.FirstOrDefault(),
        };
        var position = serieOriginale is not null && oeuvre.SeriesName?.FirstOrDefault() == serieOriginale
            ? LirePosition(oeuvre)
            : null;
        return new EditionCatalogue(livre, position);
    }

    private static string? ConstruireTitre(Oeuvre oeuvre)
    {
        var edition = oeuvre.Editions?.Docs?.FirstOrDefault();
        var sousTitreInutile = string.IsNullOrWhiteSpace(edition?.Subtitle)
            || edition.Title?.Contains(edition.Subtitle, StringComparison.OrdinalIgnoreCase) == true;
        return sousTitreInutile ? edition?.Title : $"{edition!.Title} : {edition.Subtitle}";
    }

    // « 1-3 » désigne un recueil, pas un tome.
    private static int? LirePosition(Oeuvre oeuvre)
    {
        return oeuvre.SeriesName is { Count: > 0 }
            && int.TryParse(oeuvre.SeriesPosition?.FirstOrDefault(), NumberStyles.None, CultureInfo.InvariantCulture, out var position)
                ? position
                : null;
    }

    private static DateTime? LireAnnee(string? date)
    {
        var annee = Regex.Match(date ?? string.Empty, @"\b(1[5-9]|20)\d{2}\b", RegexOptions.NonBacktracking);
        return annee.Success
            ? new DateTime(int.Parse(annee.Value, CultureInfo.InvariantCulture), 1, 1, 0, 0, 0, DateTimeKind.Utc)
            : null;
    }

    // Renvoie null si Open Library n'a pas répondu.
    private async Task<IReadOnlyList<Oeuvre>?> InterrogerAsync(string requete, int page, CancellationToken cancellationToken)
    {
        using var annulation = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        annulation.CancelAfter(DelaiMaxRequete);
        try
        {
            var url = $"https://openlibrary.org/search.json?q={Uri.EscapeDataString(requete)}&lang=fr&limit={NombreOeuvresParPage}&page={page}&fields={Uri.EscapeDataString(Champs)}";
            var reponse = await _httpClient.GetFromJsonAsync<Reponse>(url, annulation.Token);
            return reponse?.Docs ?? [];
        }
        catch (Exception erreur) when (erreur is HttpRequestException or JsonException or OperationCanceledException)
        {
            cancellationToken.ThrowIfCancellationRequested();
            return null;
        }
    }

    private sealed record Reponse(List<Oeuvre>? Docs);

    private sealed record Oeuvre(
        [property: JsonPropertyName("author_name")] List<string>? AuthorName,
        [property: JsonPropertyName("series_name")] List<string>? SeriesName,
        [property: JsonPropertyName("series_position")] List<string>? SeriesPosition,
        Editions? Editions);

    private sealed record Editions(List<Edition>? Docs);

    private sealed record Edition(
        string? Title,
        string? Subtitle,
        List<string>? Language,
        List<string>? Isbn,
        [property: JsonPropertyName("cover_i")] int? CoverId,
        List<string>? Publisher,
        [property: JsonPropertyName("publish_date")] List<string>? PublishDate);
}

internal sealed record ResultatTomes(IReadOnlyList<EditionCatalogue> Editions, bool EstComplet);

// Position : place dans la série cherchée quand la source la connaît. Notice : série et numéro donnés par le catalogue.
// Sans l'un ni l'autre, le numéro est lu dans le titre.
internal sealed record EditionCatalogue(SuggestionLivreDto Livre, int? Position = null, TitreSerie? Notice = null);
