using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed record LivreDto(
    int LivreId,
    string Isbn,
    string Titre,
    string AuteurTexte,
    string? Description,
    string? Editeur,
    string? EditionNom,
    string? ImageUrl,
    DateTime? DatePublication,
    int? Note,
    DateTime DateCreation,
    DateTime? DateModification)
{
    public static LivreDto DepuisEntite(Livre livre)
    {
        return new LivreDto(
            livre.LivreId,
            livre.Isbn,
            livre.Titre,
            livre.AuteurTexte,
            livre.Description,
            livre.Editeur,
            livre.Edition?.Nom,
            livre.ImageUrl,
            livre.DatePublication,
            livre.Note,
            livre.DateCreation,
            livre.DateModification);
    }
}
