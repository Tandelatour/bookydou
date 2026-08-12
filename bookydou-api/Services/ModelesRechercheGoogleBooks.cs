namespace Bookydou.Api.Services;

internal sealed class GoogleBooksResponse
{
    public List<GoogleBooksItem>? Items { get; init; }
}

internal sealed class GoogleBooksItem
{
    public GoogleBooksVolumeInfo? VolumeInfo { get; init; }
}

internal sealed class GoogleBooksVolumeInfo
{
    public List<string>? Authors { get; init; }

    public string? Description { get; init; }

    public GoogleBooksImageLinks? ImageLinks { get; init; }

    public List<GoogleBooksIndustryIdentifier>? IndustryIdentifiers { get; init; }

    public string? Language { get; init; }

    public string? PublishedDate { get; init; }

    public string? Publisher { get; init; }

    public string? Subtitle { get; init; }

    public string? Title { get; init; }
}

internal sealed class GoogleBooksIndustryIdentifier
{
    public string? Identifier { get; init; }
}

internal sealed class GoogleBooksImageLinks
{
    public string? ExtraLarge { get; init; }

    public string? Large { get; init; }

    public string? Medium { get; init; }

    public string? Small { get; init; }

    public string? SmallThumbnail { get; init; }

    public string? Thumbnail { get; init; }
}
