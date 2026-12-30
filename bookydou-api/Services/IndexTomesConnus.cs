namespace Bookydou.Api.Services;

// Retrouve la saga d'un livre dont le titre ne la nomme pas (« Le Lotus bleu »), grâce aux séries déjà gardées en base.
internal sealed class IndexTomesConnus
{
    private readonly HashSet<string> _cles = [];
    private readonly Dictionary<string, TomeConnu> _parIsbn = [];
    private readonly Dictionary<string, Dictionary<string, TomeConnu>> _parTitre = [];

    public void Ajouter(SerieRegroupee serie)
    {
        var cle = AssistantSagasCollection.SimplifierCle(serie.Cle);
        _cles.Add(cle);
        var nomsAuteurs = AssistantTitresTomes.ExtraireNomsAuteurs(serie);
        foreach (var tome in serie.Tomes)
        {
            foreach (var isbn in tome.Isbns)
            {
                _parIsbn[isbn] = new TomeConnu(cle, tome.Numero, nomsAuteurs);
            }
        }

        var titresVus = new HashSet<string>();
        foreach (var (titre, tome) in ComparateurTomes.ListerTitres(serie))
        {
            // « Harry Potter et la chambre des secrets » et « La Chambre des secrets » désignent le même tome.
            var cleSansSerie = AssistantTitresTomes.ConstruireCleSansSerie(titre, serie.Cle);
            foreach (var cleTitre in new[] { AssistantTitreSerie.ConstruireCle(titre), cleSansSerie, $"{serie.Cle} {cleSansSerie}".Trim() })
            {
                if (cleTitre.Length == 0 || !titresVus.Add(cleTitre))
                {
                    continue;
                }

                if (!_parTitre.TryGetValue(cleTitre, out var tomes))
                {
                    _parTitre[cleTitre] = tomes = [];
                }

                tomes[cle] = new TomeConnu(cle, tome.Numero, nomsAuteurs);
            }
        }
    }

    public bool ContientSerie(string cle) => _cles.Contains(cle);

    // Un titre seul ne suffit pas : l'auteur doit concorder, et une seule saga doit convenir.
    public TomeConnu? Trouver(string? isbn, IEnumerable<string> titres, string auteurTexte)
    {
        if (isbn is not null && _parIsbn.TryGetValue(isbn, out var tomeParIsbn))
        {
            return tomeParIsbn;
        }

        var noms = AssistantTitresTomes.ExtraireNomsAuteurs(auteurTexte);
        var tomes = titres
            .Select(AssistantTitreSerie.ConstruireCle)
            .SelectMany(cle => (_parTitre.GetValueOrDefault(cle)?.Values.AsEnumerable() ?? [])
                .Select(tome => (Tome: tome, EstNomSerie: AssistantSagasCollection.SimplifierCle(cle) == tome.CleSerie)))
            .Where(resultat => resultat.Tome.NomsAuteurs.Intersect(noms).Any())
            // « Hunger Games : L'Embrasement » est le tome 2, même si le tome 1 s'appelle « Hunger Games ».
            .OrderBy(resultat => resultat.EstNomSerie)
            .Select(resultat => resultat.Tome)
            .DistinctBy(tome => tome.CleSerie)
            .Take(2)
            .ToList();
        return tomes.Count == 1 ? tomes[0] : null;
    }
}

internal sealed record TomeConnu(string CleSerie, int Numero, string[] NomsAuteurs);
