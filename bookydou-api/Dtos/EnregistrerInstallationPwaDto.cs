using System.ComponentModel.DataAnnotations;

namespace Bookydou.Api.Dtos;

public sealed class EnregistrerInstallationPwaDto
{
    [Required]
    [StringLength(36, MinimumLength = 36)]
    public string IdentifiantInstallation { get; init; } = string.Empty;

    [Required]
    [StringLength(20)]
    public string Plateforme { get; init; } = string.Empty;
}
