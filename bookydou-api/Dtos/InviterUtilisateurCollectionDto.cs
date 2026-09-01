using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed class InviterUtilisateurCollectionDto
{
    public string Login { get; set; } = string.Empty;
    public RoleMembreCollection Role { get; set; } = RoleMembreCollection.Enrichissement;
}
