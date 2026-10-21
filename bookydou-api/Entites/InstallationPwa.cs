namespace Bookydou.Api.Entites;

public sealed class InstallationPwa
{
    public int InstallationPwaId { get; set; }

    public string IdentifiantInstallation { get; set; } = string.Empty;

    public string Plateforme { get; set; } = string.Empty;

    public DateTime DateInstallation { get; set; } = DateTime.UtcNow;
}
