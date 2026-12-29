using Bookydou.Api.Dtos;
using Bookydou.Api.Validations;

namespace Bookydou.Api.Services;

// Transforme une liste d'éditions en séries : une ligne par tome, dans l'ordre, avec la meilleure édition de chacun.
internal static class AssistantRegroupementSeries
{
    private const int NombreMinimumTomes = 2;
    private const int NombreMaximumSeries = 12;
    private const int RapportMaximumTomesManquants = 4;

    private static readonly char[] SeparateursTitre = [',', ':', '!', '-', '–'];

    public static IReadOnlyList<SerieRegroupee> Regrouper(IEnumerable<EditionCatalogue> catalogue, string terme)
    {
        var jetonsTerme = OutilsRechercheTexteLivres.ExtraireJetonsSignificatifs(terme);
        var cleTerme = AssistantTitreSerie.ConstruireCle(terme);
        if (jetonsTerme.Length == 0)
        {
            jetonsTerme = OutilsRechercheTexteLivres.ExtraireJetons(terme);
        }

        var editions = catalogue
            .Where(edition => EstEnFrancais(edition.Livre))
            .Select(edition => ConstruireEdition(edition, terme))
            .OfType<EditionTome>()
            .Where(edition => CorrespondAuTerme(edition, jetonsTerme))
            .ToList();

        return RattacherTitresInverses(HarmoniserNumerotation(editions, cleTerme), cleTerme)
            .GroupBy(edition => edition.CleSerie)
            .Select(groupe => ConstruireSerie(groupe.Key, groupe.ToList()))
            .Where(serie => serie.Tomes.Count >= NombreMinimumTomes)
            .OrderByDescending(serie => serie.Cle == cleTerme)
            .ThenByDescending(serie => serie.Tomes.Count)
            .Take(NombreMaximumSeries)
            .ToList();
    }

    private static bool EstEnFrancais(SuggestionLivreDto livre)
    {
        // Sans langue indiquée, l'ISBN dit si l'édition est francophone.
        return string.IsNullOrWhiteSpace(livre.Langue)
            ? livre.Isbn is null || EstIsbnFrancais(livre.Isbn)
            : livre.Langue.StartsWith("fr", StringComparison.OrdinalIgnoreCase);
    }

    private static EditionTome? ConstruireEdition(EditionCatalogue edition, string terme)
    {
        var analyse = AssistantTitreSerie.Analyser(edition.Livre.Titre);
        if (edition.Position is int position)
        {
            // Un recueil porte la place de son premier tome : ce n'est pas le tome lui-même.
            if (OutilsRechercheTexteLivres.NormaliserTexte(edition.Livre.Titre).Contains("integrale", StringComparison.Ordinal))
            {
                return null;
            }

            var titre = analyse is null ? edition.Livre.Titre : analyse.TitreTome;
            var estSeulementLaSerie = AssistantTitreSerie.ConstruireCle(titre) == AssistantTitreSerie.ConstruireCle(terme) && position > 1;
            return new EditionTome(edition.Livre, terme, position, estSeulementLaSerie ? null : titre, OrigineNumero.Position);
        }

        return analyse is null
            ? null
            : new EditionTome(
                edition.Livre,
                RetirerEditeur(analyse.Serie, edition.Livre.Editeur),
                analyse.Numero,
                analyse.TitreTome,
                analyse.EstExplicite ? OrigineNumero.TitreExplicite : OrigineNumero.Titre);
    }

    // « Les Schtroumpfs Lombard - Tome 31 », publié par « Le Lombard ».
    private static string RetirerEditeur(string serie, string? editeur)
    {
        var dernierMot = serie.LastIndexOf(' ');
        return dernierMot > 0
            && OutilsRechercheTexteLivres.ExtraireJetons(editeur).Contains(OutilsRechercheTexteLivres.NormaliserTexte(serie[dernierMot..]))
                ? serie[..dernierMot]
                : serie;
    }

    // Certaines séries sont découpées autrement en France (« Le Trône de fer » a bien plus de tomes que l'original) :
    // si les titres français vont nettement plus loin, seule leur numérotation compte. Sinon, celle de la série fait foi.
    private static List<EditionTome> HarmoniserNumerotation(List<EditionTome> editions, string cleTerme)
    {
        var positions = editions.Where(edition => edition.Origine == OrigineNumero.Position).ToList();
        if (positions.Select(edition => edition.Numero).Distinct().Count() < NombreMinimumTomes)
        {
            return editions;
        }

        var dernierePosition = positions.Max(edition => edition.Numero);
        var numerosAuDela = editions
            .Where(edition => edition.CleSerie == cleTerme && edition.Numero > dernierePosition)
            .Select(edition => edition.Numero)
            .Distinct()
            .Count();
        return numerosAuDela > dernierePosition
            ? editions.Except(positions).ToList()
            : editions.Where(edition => edition.CleSerie != cleTerme || edition.Numero <= dernierePosition).ToList();
    }

    // « L'œuf et les Schtroumpfs, tome 4 » : le titre du tome est à la place du nom de la série.
    private static IEnumerable<EditionTome> RattacherTitresInverses(List<EditionTome> editions, string cleTerme)
    {
        if (editions.All(edition => edition.CleSerie != cleTerme))
        {
            return editions;
        }

        var clesIsolees = editions
            .GroupBy(edition => edition.CleSerie)
            .Where(groupe => groupe.Key != cleTerme && groupe.Select(edition => edition.Numero).Distinct().Count() == 1)
            .Select(groupe => groupe.Key)
            .ToHashSet();
        var nomSerie = editions.First(edition => edition.CleSerie == cleTerme).Serie;
        return editions.Select(edition =>
        {
            if (edition.Origine != OrigineNumero.TitreExplicite || edition.TitreTome is not null || !clesIsolees.Contains(edition.CleSerie)
                || edition.CleSerie.StartsWith(cleTerme, StringComparison.Ordinal))
            {
                return edition;
            }

            // « BD Pirate : Les Schtroumpfs, tome 11 » ne donne pas de titre, seulement le numéro.
            var finitParLaSerie = AssistantTitreSerie.ConstruireCle(edition.Serie.Split(SeparateursTitre)[^1]) == cleTerme;
            return edition with
            {
                Serie = nomSerie,
                TitreTome = finitParLaSerie ? null : edition.Serie,
                Origine = OrigineNumero.TitreInverse,
            };
        });
    }

    // Tous les mots cherchés sont dans le nom de la série ou l'auteur, dont un au moins dans le nom de la série.
    private static bool CorrespondAuTerme(EditionTome edition, string[] jetonsTerme)
    {
        var jetonsSerie = OutilsRechercheTexteLivres.ExtraireJetons(edition.Serie);
        var jetonsAuteur = OutilsRechercheTexteLivres.ExtraireJetons(edition.Livre.AuteurTexte);
        var dansSerie = jetonsTerme.Where(jeton => Contient(jetonsSerie, jeton)).ToArray();
        return dansSerie.Length > 0
            && jetonsTerme.All(jeton => dansSerie.Contains(jeton) || Contient(jetonsAuteur, jeton));
    }

    private static bool Contient(string[] jetons, string recherche)
    {
        return jetons.Any(jeton => jeton.StartsWith(recherche, StringComparison.Ordinal)
            || recherche == $"{jeton}s"
            || (recherche.Length >= 5 && jeton.Length >= 5 && OutilsRechercheTexteLivres.DistanceEdition(recherche, jeton) <= 1));
    }

    private static SerieRegroupee ConstruireSerie(string cle, List<EditionTome> editions)
    {
        var nom = AssistantNomsSeries.TrouverNom(cle) ?? PlusFrequent(editions.Select(edition => edition.Serie))!;
        var editeurPrincipal = PlusFrequent(editions.Select(edition => edition.Livre.Editeur));
        var tomes = editions
            .GroupBy(edition => edition.Numero)
            .OrderBy(groupe => groupe.Key)
            .Select(groupe => ConstruireTome(nom, groupe.Key, groupe.ToList(), editeurPrincipal))
            .ToList();
        return new SerieRegroupee(cle, nom, CompleterTomesManquants(nom, tomes, PlusFrequent(editions.Select(edition => edition.Livre.AuteurTexte))!));
    }

    // Aucun catalogue n'est complet : un numéro absent au milieu de la série est proposé quand même, sans détails.
    private static List<TomeRegroupe> CompleterTomesManquants(string nomSerie, List<TomeRegroupe> tomes, string auteur)
    {
        var dernier = tomes[^1].Numero;
        if (tomes.Count < 3 || dernier > tomes.Count * RapportMaximumTomesManquants)
        {
            return tomes;
        }

        var numeros = tomes.Select(tome => tome.Numero).ToHashSet();
        var manquants = Enumerable.Range(1, dernier)
            .Where(numero => !numeros.Contains(numero))
            .Select(numero => new TomeRegroupe(
                numero,
                null,
                new SuggestionLivreDto { Titre = $"{nomSerie}, tome {numero}", AuteurTexte = Limiter(auteur), Tome = $"Tome {numero}" },
                new HashSet<string>(),
                new HashSet<string>()));
        return tomes.Concat(manquants).OrderBy(tome => tome.Numero).ToList();
    }

    private static TomeRegroupe ConstruireTome(string nomSerie, int numero, List<EditionTome> editions, string? editeurPrincipal)
    {
        var retenue = editions
            .OrderBy(edition => edition.Origine == OrigineNumero.TitreInverse)
            .ThenByDescending(edition => edition.Origine == OrigineNumero.Position)
            .ThenByDescending(edition => EstIsbnFrancais(edition.Livre.Isbn))
            .ThenByDescending(edition => edition.Livre.Isbn is not null)
            .ThenByDescending(edition => string.Equals(edition.Livre.Editeur, editeurPrincipal, StringComparison.OrdinalIgnoreCase))
            .ThenByDescending(edition => edition.TitreTome is not null)
            .ThenByDescending(edition => edition.Livre.DatePublication ?? DateTime.MinValue)
            .First();
        var titreTome = retenue.TitreTome ?? PlusFrequent(editions.Select(edition => edition.TitreTome));
        var isbns = editions.Select(edition => edition.Livre.Isbn).OfType<string>().Select(ValidationIsbn.Normaliser).ToHashSet();
        var titres = editions.Select(edition => OutilsRechercheTexteLivres.NormaliserCompact(edition.TitreTome))
            .Where(titre => titre.Length > 0)
            .ToHashSet();
        var titre = titreTome is null ? $"{nomSerie}, tome {numero}" : $"{nomSerie}, tome {numero} : {titreTome}";

        var livre = new SuggestionLivreDto
        {
            Isbn = retenue.Livre.Isbn,
            Titre = Limiter(titre),
            AuteurTexte = Limiter(retenue.Livre.AuteurTexte),
            Description = PremiereValeur(retenue, editions, edition => edition.Description),
            Editeur = retenue.Livre.Editeur is null ? null : Limiter(retenue.Livre.Editeur),
            Tome = $"Tome {numero}",
            ImageUrl = PremiereValeur(retenue, editions, edition => edition.ImageUrl) ?? ConstruireUrlCouverture(retenue.Livre.Isbn),
            DatePublication = retenue.Livre.DatePublication,
            Langue = retenue.Livre.Langue,
        };
        return new TomeRegroupe(numero, titreTome, livre, isbns, titres);
    }

    // La couverture ou le résumé d'une autre édition du même tome vaut mieux que rien.
    private static string? PremiereValeur(EditionTome retenue, List<EditionTome> editions, Func<SuggestionLivreDto, string?> champ)
    {
        return editions.Prepend(retenue)
            .Select(edition => champ(edition.Livre))
            .FirstOrDefault(valeur => !string.IsNullOrWhiteSpace(valeur));
    }

    private static bool EstIsbnFrancais(string? isbn)
    {
        return isbn is not null
            && (isbn.StartsWith("9782", StringComparison.Ordinal)
                || isbn.StartsWith("97910", StringComparison.Ordinal)
                || (isbn.Length == 10 && isbn.StartsWith('2')));
    }

    private static string? ConstruireUrlCouverture(string? isbn)
    {
        return isbn is null ? null : $"https://covers.openlibrary.org/b/isbn/{isbn}-L.jpg?default=false";
    }

    private static string? PlusFrequent(IEnumerable<string?> valeurs)
    {
        return valeurs
            .Where(valeur => !string.IsNullOrWhiteSpace(valeur))
            .GroupBy(valeur => valeur)
            .OrderByDescending(groupe => groupe.Count())
            .Select(groupe => groupe.Key)
            .FirstOrDefault();
    }

    private static string Limiter(string valeur) => valeur.Length <= 255 ? valeur : valeur[..255];

    private enum OrigineNumero
    {
        Position,
        TitreExplicite,
        Titre,
        TitreInverse,
    }

    private sealed record EditionTome(SuggestionLivreDto Livre, string Serie, int Numero, string? TitreTome, OrigineNumero Origine)
    {
        public string CleSerie => AssistantTitreSerie.ConstruireCle(Serie);
    }
}

internal sealed record SerieRegroupee(string Cle, string Nom, IReadOnlyList<TomeRegroupe> Tomes);

internal sealed record TomeRegroupe(
    int Numero,
    string? Titre,
    SuggestionLivreDto Livre,
    IReadOnlySet<string> Isbns,
    IReadOnlySet<string> TitresCompacts);
