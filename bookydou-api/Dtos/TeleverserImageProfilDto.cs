using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace Bookydou.Api.Dtos;

public sealed class TeleverserImageProfilDto
{
    [Required(ErrorMessage = "L'image de profil est obligatoire.")]
    public IFormFile? ImageProfil { get; init; }
}
