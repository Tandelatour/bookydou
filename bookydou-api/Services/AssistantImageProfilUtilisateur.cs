using Bookydou.Api.Entites;

namespace Bookydou.Api.Services;

public static class AssistantImageProfilUtilisateur
{
    public const long TailleMaxOctets = 2 * 1024 * 1024;

    private static readonly HashSet<string> TypesMimeAutorises = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/jpeg",
        "image/png",
        "image/webp",
    };

    public static string? ConstruireUrlAffichage(HttpRequest requeteHttp, Utilisateur utilisateur)
    {
        if (utilisateur.ImageProfilDonnees is { Length: > 0 })
        {
            var version = (utilisateur.DateModification ?? utilisateur.DateCreation).Ticks;
            return $"{requeteHttp.Scheme}://{requeteHttp.Host}/api/utilisateurs/{utilisateur.UtilisateurId}/image?v={version}";
        }

        return string.IsNullOrWhiteSpace(utilisateur.ImageProfilUrl)
            ? null
            : utilisateur.ImageProfilUrl.Trim();
    }

    public static bool EstTypeMimeAutorise(string? typeMime)
    {
        return !string.IsNullOrWhiteSpace(typeMime) && TypesMimeAutorises.Contains(typeMime.Trim());
    }
}
