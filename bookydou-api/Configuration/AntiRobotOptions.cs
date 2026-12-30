namespace Bookydou.Api.Configuration;

// Clés du contrôle anti-robot Cloudflare Turnstile. Sans les deux clés, le contrôle est désactivé.
public sealed class AntiRobotOptions
{
    public const string NomSection = "AntiRobot";

    public string CleSite { get; init; } = string.Empty;

    public string CleSecrete { get; init; } = string.Empty;

    public bool EstActif => !string.IsNullOrWhiteSpace(CleSite) && !string.IsNullOrWhiteSpace(CleSecrete);
}
