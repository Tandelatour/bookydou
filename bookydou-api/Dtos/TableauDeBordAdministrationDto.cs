namespace Bookydou.Api.Dtos;

public sealed record TableauDeBordAdministrationDto(
    int NombreUtilisateurs,
    int NombreLivres,
    IReadOnlyList<UtilisateurRecentAdministrationDto> DerniersUtilisateurs,
    IReadOnlyList<LivreRecentAdministrationDto> DerniersLivres);

public sealed record UtilisateurRecentAdministrationDto(
    string Login,
    string Email,
    DateTime DateInscription);

public sealed record LivreRecentAdministrationDto(
    string Titre,
    string Auteur,
    string? Isbn,
    DateTime DateAjout);
