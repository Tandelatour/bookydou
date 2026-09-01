namespace Bookydou.Api.Dtos;

public sealed record UtilisateurSuggestionDto(
    int UtilisateurId,
    string Login,
    bool EstMembre,
    bool InvitationEnAttente);
