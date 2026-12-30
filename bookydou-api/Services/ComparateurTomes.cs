using Bookydou.Api.Validations;

namespace Bookydou.Api.Services;

// Livre d'une collection, analysé pour être comparé aux tomes d'une série.
// Titre est celui du tome ; il est vide quand le livre ne donne que la série et le numéro.
internal sealed record LivrePresent(int LivreId, string? Isbn, string CleSerie, int? Numero, string Titre, string[] NomsAuteurs)
{
    public static LivrePresent Construire(int livreId, string? isbn, string titre, string? tome, string auteurTexte)
    {
        var analyse = AssistantTitreSerie.Analyser(titre);
        return new LivrePresent(
            livreId,
            ValidationIsbn.EstValide(isbn) ? ValidationIsbn.ConvertirEn13(isbn!) : null,
            AssistantTitreSerie.ConstruireCle(analyse?.Serie ?? ExtraireDebutTitre(titre)),
            analyse?.Numero ?? AssistantTitreSerie.LireNumero(tome),
            analyse is null ? titre : analyse.TitreTome ?? string.Empty,
            AssistantTitresTomes.ExtraireNomsAuteurs(auteurTexte));
    }

    // « Dune : Le Messie de Dune » → « Dune ».
    public static string ExtraireDebutTitre(string titre) =>
        titre.Split([" : ", " - ", " – "], 2, StringSplitOptions.None)[0];
}

// Retrouve à quel tome d'une série correspond un livre, quelle que soit son édition.
internal sealed class ComparateurTomes
{
    private readonly string _cleSerie;
    private readonly HashSet<string> _nomsAuteurs;
    private readonly Dictionary<string, TomeRegroupe> _parIsbn = [];
    private readonly Dictionary<string, TomeRegroupe> _parTitre = [];
    private readonly Dictionary<int, TomeRegroupe> _parNumero = [];

    public ComparateurTomes(SerieRegroupee serie)
    {
        _cleSerie = serie.Cle;
        _nomsAuteurs = [.. AssistantTitresTomes.ExtraireNomsAuteurs(serie)];
        // Le titre retenu pour un tome l'emporte sur les variantes, parfois communes à deux tomes (« Alors, tout tombe »).
        foreach (var (titre, tome) in ListerTitres(serie))
        {
            _parTitre.TryAdd(AssistantTitresTomes.ConstruireCleSansSerie(titre, serie.Cle), tome);
        }

        foreach (var tome in serie.Tomes)
        {
            _parNumero.TryAdd(tome.Numero, tome);
            foreach (var isbn in tome.Isbns)
            {
                _parIsbn.TryAdd(isbn, tome);
            }
        }
    }

    public static IEnumerable<(string Titre, TomeRegroupe Tome)> ListerTitres(SerieRegroupee serie) =>
        serie.Tomes.Where(tome => tome.Titre is not null).Select(tome => (tome.Titre!, tome))
            .Concat(serie.Tomes.SelectMany(tome => tome.Titres.Select(titre => (titre, tome))));

    // Le titre passe avant le numéro : d'une édition à l'autre, la numérotation peut changer.
    public TomeRegroupe? Trouver(LivrePresent livre)
    {
        if (livre.Isbn is not null && _parIsbn.TryGetValue(livre.Isbn, out var tomeParIsbn))
        {
            return tomeParIsbn;
        }

        // Sans auteur connu d'un côté ou de l'autre, le titre décide seul.
        var estMemeAuteur = livre.NomsAuteurs.Length == 0 || _nomsAuteurs.Count == 0 || livre.NomsAuteurs.Any(_nomsAuteurs.Contains);
        var parties = estMemeAuteur ? AssistantTitresTomes.ExtraireParties(livre.Titre) : [];
        var cles = parties.Select(partie => AssistantTitresTomes.ConstruireCleSansSerie(partie, _cleSerie)).ToArray();
        var tomeParTitre = cles
            .Where(cle => cle.Length > 0)
            .Select(cle => _parTitre.GetValueOrDefault(cle))
            .FirstOrDefault(tome => tome is not null);
        if (tomeParTitre is not null)
        {
            return tomeParTitre;
        }

        if (livre.Numero is int numero)
        {
            return livre.CleSerie == _cleSerie ? _parNumero.GetValueOrDefault(numero) : null;
        }

        // « Dune » est le tome 1 de « Dune » ; « Dune : édition illustrée » reste à ranger à la main.
        return cles.Length > 0 && cles.All(cle => cle.Length == 0) && AssistantTitreSerie.ConstruireCle(parties[0]) == _cleSerie
            ? _parTitre.GetValueOrDefault(string.Empty)
            : null;
    }
}
