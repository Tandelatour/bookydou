using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed record LivreDto(
    int LivreId,
    string? Isbn,
    string Titre,
    string AuteurTexte,
    string? Description,
    string? Editeur,
    string? EditionNom,
    string? Tome,
    string? ImageUrl,
    DateTime? DatePublication,
    int? Note,
    DateTime DateCreation,
    DateTime? DateModification)
{
    public static LivreDto DepuisEntite(Livre livre, string? imageUrl = null)
    {
        return new LivreDto(
            livre.LivreId,
            livre.Isbn,
            livre.Titre,
            livre.AuteurTexte,
            livre.Description,
            livre.Editeur,
            livre.Edition?.Nom,
            livre.Tome,
            imageUrl ?? livre.ImageUrl,
            livre.DatePublication,
            livre.Note,
            livre.DateCreation,
            livre.DateModification);
    }
}
