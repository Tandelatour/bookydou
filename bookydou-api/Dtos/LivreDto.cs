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
    DateTime? DateModification,
    bool PeutModifier)
{
    public static LivreDto DepuisEntite(Livre livre, int? notePersonnelle, bool peutModifier)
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
            livre.ImageUrl,
            livre.DatePublication,
            notePersonnelle,
            livre.DateCreation,
            livre.DateModification,
            peutModifier);
    }
}
