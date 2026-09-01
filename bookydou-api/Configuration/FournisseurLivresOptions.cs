namespace Bookydou.Api.Configuration;

public sealed class FournisseurLivresOptions
{
    public const string NomSection = "BooksProvider";

    public string BaseUrl { get; init; } = "https://www.googleapis.com/books/v1/";

    public string ApiKey { get; init; } = string.Empty;

    public string LanguePrioritaire { get; init; } = "fr";

    public int NombreResultatsMax { get; init; } = 50;

    public int NombreResultatsAutocompletion { get; init; } = 8;
}
