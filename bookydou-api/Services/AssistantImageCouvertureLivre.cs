namespace Bookydou.Api.Services;

public static class AssistantImageCouvertureLivre
{
    public const long TailleMaxOctets = 5 * 1024 * 1024;

    private static readonly HashSet<string> TypesMimeAutorises = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/jpeg",
        "image/png",
        "image/webp",
    };

    public static bool EstTypeMimeAutorise(string? typeMime)
    {
        return !string.IsNullOrWhiteSpace(typeMime)
            && TypesMimeAutorises.Contains(typeMime.Trim());
    }
}
