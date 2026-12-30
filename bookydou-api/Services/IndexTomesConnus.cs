namespace Bookydou.Api.Services;

// Retrouve la saga d'un livre dont le titre ne la nomme pas (« Le Lotus bleu »), grâce aux séries déjà gardées en base.
internal sealed class IndexTomesConnus
{
    private const int LongueurMinimumTitre = 6;
    private const int LongueurMinimumNomAuteur = 3;

    private readonly HashSet<string> _cles = [];
    private readonly Dictionary<string, TomeConnu> _parIsbn = [];
    private readonly Dictionary<string, Dictionary<string, TomeConnu>> _parTitre = [];

    public void Ajouter(SerieRegroupee serie)
    {
        var cle = AssistantSagasCollection.SimplifierCle(serie.Cle);
        _cles.Add(cle);
        // Un même auteur est noté sous son nom ou son pseudonyme selon les éditions : ceux de toute la série comptent.
        var nomsAuteurs = serie.Tomes.SelectMany(tome => ExtraireNoms(tome.Livre.AuteurTexte)).Distinct().ToArray();
        foreach (var tome in serie.Tomes)
        {
            var tomeConnu = new TomeConnu(cle, tome.Numero, nomsAuteurs);
            foreach (var isbn in tome.Isbns)
            {
                _parIsbn[isbn] = tomeConnu;
            }

            foreach (var titre in tome.TitresCompacts.Where(titre => titre.Length >= LongueurMinimumTitre))
            {
                if (!_parTitre.TryGetValue(titre, out var tomes))
                {
                    _parTitre[titre] = tomes = [];
                }

                tomes[cle] = tomeConnu;
            }
        }
    }

    public bool ContientSerie(string cle) => _cles.Contains(cle);

    // Un titre seul ne suffit pas : l'auteur doit concorder, et une seule saga doit convenir.
    public TomeConnu? Trouver(string? isbn, IEnumerable<string> titresCompacts, string auteurTexte)
    {
        if (isbn is not null && _parIsbn.TryGetValue(isbn, out var tomeParIsbn))
        {
            return tomeParIsbn;
        }

        var noms = ExtraireNoms(auteurTexte);
        var tomes = titresCompacts
            .SelectMany(titre => _parTitre.GetValueOrDefault(titre)?.Values.AsEnumerable() ?? [])
            .Where(tome => tome.NomsAuteurs.Intersect(noms).Any())
            .DistinctBy(tome => tome.CleSerie)
            .Take(2)
            .ToList();
        return tomes.Count == 1 ? tomes[0] : null;
    }

    private static string[] ExtraireNoms(string auteurTexte) =>
        OutilsRechercheTexteLivres.ExtraireJetons(auteurTexte)
            .Where(nom => nom.Length >= LongueurMinimumNomAuteur)
            .Distinct()
            .ToArray();
}

internal sealed record TomeConnu(string CleSerie, int Numero, string[] NomsAuteurs);
