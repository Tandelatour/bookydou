using Bookydou.Api.Validations;

namespace Bookydou.Api.Services;

// Livre d'une collection, analysé pour être comparé aux tomes d'une série.
internal sealed record LivrePresent(int LivreId, string? Isbn, string CleSerie, int? Numero, string TitreCompact)
{
    private const int LongueurMinimumTitreTome = 6;

    public static LivrePresent Construire(int livreId, string? isbn, string titre, string? tome)
    {
        var analyse = AssistantTitreSerie.Analyser(titre);
        return new LivrePresent(
            livreId,
            ValidationIsbn.EstValide(isbn) ? ValidationIsbn.ConvertirEn13(isbn!) : null,
            AssistantTitreSerie.ConstruireCle(analyse?.Serie ?? ExtraireDebutTitre(titre)),
            analyse?.Numero ?? AssistantTitreSerie.LireNumero(tome),
            OutilsRechercheTexteLivres.NormaliserCompact(analyse is null ? titre : analyse.TitreTome));
    }

    // « Dune : Le Messie de Dune » → « Dune ».
    public static string ExtraireDebutTitre(string titre) =>
        titre.Split([" : ", " - ", " – "], 2, StringSplitOptions.None)[0];

    // Une autre édition du même tome compte comme « déjà là » : même série et même numéro, ou même titre de tome.
    public bool EstMemeTome(SerieRegroupee serie, TomeRegroupe tome)
    {
        if (Isbn is not null && tome.Isbns.Contains(Isbn))
        {
            return true;
        }

        if (Numero.HasValue)
        {
            return Numero == tome.Numero && (CleSerie == serie.Cle || EstTitreDuTome(tome));
        }

        return EstTitreDuTome(tome);
    }

    private bool EstTitreDuTome(TomeRegroupe tome) =>
        TitreCompact.Length >= LongueurMinimumTitreTome && tome.TitresCompacts.Contains(TitreCompact);
}
