using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed record CollectionLivreDto(
    int LivreId,
    string? Isbn,
    string Titre,
    string AuteurTexte,
    string? Description,
    string? Editeur,
    string? EditionNom,
    string? Tome,
    DateTime? DatePublication,
    string? ImageUrl,
    int? Note,
    IReadOnlyList<string> Genres,
    DateTime DateCreationLivre,
    DateTime DateAjoutCollection,
    DateTime? DateModificationLecture,
    bool Lu)
{
    public static CollectionLivreDto DepuisEntite(CollectionLivre collectionLivre, int utilisateurId)
    {
        return new CollectionLivreDto(
            collectionLivre.LivreId,
            collectionLivre.Livre.Isbn,
            collectionLivre.Livre.Titre,
            collectionLivre.Livre.AuteurTexte,
            collectionLivre.Livre.Description,
            collectionLivre.Livre.Editeur,
            collectionLivre.Livre.Edition?.Nom,
            collectionLivre.Livre.Tome,
            collectionLivre.Livre.DatePublication,
            collectionLivre.Livre.ImageUrl,
            collectionLivre.Livre.Note,
            collectionLivre.Livre.Genres
                .OrderBy(genre => genre.Libelle)
                .Select(genre => genre.Libelle)
                .ToList(),
            collectionLivre.Livre.DateCreation,
            collectionLivre.DateCreation,
            collectionLivre.Lectures.FirstOrDefault(lecture => lecture.UtilisateurId == utilisateurId)?.DateModification,
            collectionLivre.Lectures.FirstOrDefault(lecture => lecture.UtilisateurId == utilisateurId)?.Lu ?? false);
    }
}
