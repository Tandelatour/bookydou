using System.Text.Json.Serialization;
using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed class ModifierMembreCollectionDto
{
    [JsonRequired]
    public RoleMembreCollection Role { get; set; }
}
