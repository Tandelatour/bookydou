using Bookydou.Api.Entites;

namespace Bookydou.Api.Dtos;

public sealed record CollectionLivreDto(
    int LivreId,
    string Isbn,
    string Titre,
    string AuteurTexte,
    string? Editeur,
    string? EditionNom,
    DateTime? DatePublication,
    string? ImageUrl,
    bool Lu)
{
    public static CollectionLivreDto DepuisEntite(CollectionLivre collectionLivre)
    {
        return new CollectionLivreDto(
            collectionLivre.LivreId,
            collectionLivre.Livre.Isbn,
            collectionLivre.Livre.Titre,
            collectionLivre.Livre.AuteurTexte,
            collectionLivre.Livre.Editeur,
            collectionLivre.Livre.Edition?.Nom,
            collectionLivre.Livre.DatePublication,
            collectionLivre.Livre.ImageUrl,
            collectionLivre.Lu);
    }
}
