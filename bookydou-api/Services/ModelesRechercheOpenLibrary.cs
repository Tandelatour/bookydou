using System.Text.Json.Serialization;

namespace Bookydou.Api.Services;

internal sealed class OpenLibrarySearchResponse
{
    [JsonPropertyName("docs")]
    public List<OpenLibraryDocument>? Docs { get; init; }
}

internal sealed record OpenLibraryDocument
{
    [JsonPropertyName("key")]
    public string? Cle { get; init; }

    [JsonPropertyName("author_name")]
    public List<string>? AuthorName { get; init; }

    [JsonPropertyName("cover_i")]
    public int? CoverId { get; init; }

    [JsonPropertyName("first_publish_year")]
    public int? FirstPublishYear { get; init; }

    [JsonPropertyName("isbn")]
    public List<string>? Isbn { get; init; }

    [JsonPropertyName("language")]
    public List<string>? Language { get; init; }

    [JsonPropertyName("publisher")]
    public List<string>? Publisher { get; init; }

    [JsonPropertyName("series_name")]
    public List<string>? SeriesName { get; init; }

    [JsonPropertyName("title")]
    public string? Title { get; init; }

    [JsonPropertyName("edition_count")]
    public int? NombreEditions { get; init; }

    [JsonPropertyName("readinglog_count")]
    public int? NombreLecteurs { get; init; }

    [JsonPropertyName("ratings_count")]
    public int? NombreNotes { get; init; }

    [JsonPropertyName("editions")]
    public OpenLibraryEditions? Editions { get; init; }

    [JsonIgnore]
    public bool EstEditionChoisie { get; init; }
}

internal sealed record OpenLibraryEditions(List<OpenLibraryEdition>? Docs);

internal sealed record OpenLibraryEdition(
    string? Title,
    List<string>? Language,
    List<string>? Isbn,
    List<string>? Publisher,
    [property: JsonPropertyName("cover_i")] int? CoverId);
