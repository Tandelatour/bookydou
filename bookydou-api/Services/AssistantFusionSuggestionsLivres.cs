using Bookydou.Api.Dtos;

namespace Bookydou.Api.Services;

internal static class AssistantFusionSuggestionsLivres
{
    // Quand plusieurs sources décrivent la même édition, la suggestion retenue reprend
    // la couverture ou la description d'une autre source si elle n'en a pas (la BnF ne fournit pas d'image).
    public static SuggestionLivreDto CompleterDepuisDoublons(
        SuggestionLivreDto retenue,
        IEnumerable<SuggestionLivreDto> doublons)
    {
        var autres = doublons.Where(doublon => !ReferenceEquals(doublon, retenue)).ToList();
        var imageUrl = PremiereValeur(retenue.ImageUrl, autres.Select(doublon => doublon.ImageUrl));
        var description = PremiereValeur(retenue.Description, autres.Select(doublon => doublon.Description));

        if (imageUrl == retenue.ImageUrl && description == retenue.Description)
        {
            return retenue;
        }

        return new SuggestionLivreDto
        {
            Isbn = retenue.Isbn,
            Titre = retenue.Titre,
            AuteurTexte = retenue.AuteurTexte,
            Description = description,
            Editeur = retenue.Editeur,
            EditionNom = retenue.EditionNom,
            Tome = retenue.Tome,
            ImageUrl = imageUrl,
            DatePublication = retenue.DatePublication,
            Note = retenue.Note,
            Langue = retenue.Langue,
        };
    }

    private static string? PremiereValeur(string? valeurRetenue, IEnumerable<string?> autresValeurs)
    {
        return string.IsNullOrWhiteSpace(valeurRetenue)
            ? autresValeurs.FirstOrDefault(valeur => !string.IsNullOrWhiteSpace(valeur)) ?? valeurRetenue
            : valeurRetenue;
    }
}
