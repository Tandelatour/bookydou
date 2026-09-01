using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed record InvitationCollectionDto(
    int InvitationCollectionId,
    int CollectionId,
    string NomCollection,
    string LoginInviteur,
    string Role,
    DateTime DateExpiration)
{
    public static InvitationCollectionDto DepuisEntite(InvitationCollection invitation)
    {
        return new InvitationCollectionDto(
            invitation.InvitationCollectionId,
            invitation.CollectionId,
            invitation.Collection.Nom,
            invitation.UtilisateurInviteur.Login,
            invitation.Role.ToString(),
            invitation.DateExpiration);
    }
}

public sealed record InvitationCollectionGestionDto(
    int InvitationCollectionId,
    int CollectionId,
    string LoginInvite,
    string Role,
    DateTime DateExpiration)
{
    public static InvitationCollectionGestionDto DepuisEntite(InvitationCollection invitation)
    {
        return new InvitationCollectionGestionDto(
            invitation.InvitationCollectionId,
            invitation.CollectionId,
            invitation.UtilisateurInvite.Login,
            invitation.Role.ToString(),
            invitation.DateExpiration);
    }
}
