using System.Text.Json.Serialization;

namespace Bookydou.Api.Services;

internal sealed class OpenLibrarySearchResponse
{
    [JsonPropertyName("docs")]
    public List<OpenLibraryDocument>? Docs { get; init; }
}

internal sealed class OpenLibraryDocument
{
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
}
