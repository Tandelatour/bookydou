using Bookydou.Api.Dtos;

namespace Bookydou.Api.Services;

internal static class AssistantFusionSuggestionsLivres
{
    // Quand plusieurs sources décrivent le même livre, la suggestion retenue reprend
    // la couverture ou la description d'une autre source si elle n'en a pas (la BnF ne fournit pas d'image).
    public static SuggestionLivreDto CompleterDepuisDoublons(
        SuggestionLivreDto retenue,
        IEnumerable<SuggestionLivreDto> doublons)
    {
        var autres = doublons.Where(doublon => !ReferenceEquals(doublon, retenue)).ToList();
        var imageUrl = PremiereValeur(retenue.ImageUrl, autres.Select(doublon => doublon.ImageUrl));
        var description = PremiereValeur(retenue.Description, autres.Select(doublon => doublon.Description));

        return retenue with { ImageUrl = imageUrl, Description = description };
    }

    private static string? PremiereValeur(string? valeurRetenue, IEnumerable<string?> autresValeurs)
    {
        return string.IsNullOrWhiteSpace(valeurRetenue)
            ? autresValeurs.FirstOrDefault(valeur => !string.IsNullOrWhiteSpace(valeur)) ?? valeurRetenue
            : valeurRetenue;
    }
}
