using Bookydou.Api.Dtos;
using Bookydou.Api.Validations;

namespace Bookydou.Api.Services;

// Transforme une liste d'éditions en séries : une ligne par tome, dans l'ordre, avec la meilleure édition de chacun.
internal static class AssistantRegroupementSeries
{
    private const int NombreMinimumTomes = 2;
    private const int NombreMaximumSeries = 12;
    private const int NombreMaximumMotsAuteurs = 4;

    private static readonly string[] MotsHorsSerie = ["integrale", "coffret", "poster"];
    private static readonly char[] SeparateursTitre = [',', ':', '!', '-', '–'];

    public static IReadOnlyList<SerieRegroupee> Regrouper(IReadOnlyList<EditionCatalogue> catalogue, string terme, bool ordreVerifie)
    {
        var jetonsTerme = ExtraireJetonsTerme(terme);
        var cleTerme = AssistantTitreSerie.ConstruireCle(terme);
        var editions = ConstruireEditions(catalogue, terme).Where(edition => CorrespondAuTerme(edition, jetonsTerme)).ToList();
        // Une édition de poche numérotée dans sa collection (« Folio junior, 961 ») ne donne pas le numéro du tome.
        var livresSansNumero = catalogue
            .Where(edition => edition.Position is null && EstEnFrancais(edition.Livre)
                && (edition.Notice is null || !NommeLaSerie(edition.Notice.Serie, jetonsTerme)))
            .Select(edition => edition.Livre)
            .Where(livre => AssistantTitreSerie.Analyser(livre.Titre) is null)
            .ToList();

        var groupes = RattacherTitresInverses(HarmoniserNumerotation(editions, cleTerme), cleTerme)
            .GroupBy(edition => edition.CleSerie)
            .SelectMany(groupe => AssistantCoherenceSeries.SeparerParAuteur(groupe.ToList())
                .Where((homogene, index) => index == 0 || CompterTomes(homogene) > NombreMinimumTomes))
            .OrderByDescending(groupe => groupe[0].CleSerie == cleTerme)
            .ThenByDescending(CompterTomes);
        var noms = new HashSet<string>();
        var series = AssistantCoherenceSeries.Fusionner(groupes)
            .Select(groupe => ordreVerifie ? groupe : AssistantCoherenceSeries.RetirerDerniersTomesDouteux(groupe))
            .Where(groupe => CompterTomes(groupe) >= NombreMinimumTomes)
            .Select(groupe => ConstruireSerie(
                AssistantCoherenceSeries.AttribuerIsbns(AssistantCoherenceSeries.RattacherSansNumero(groupe, livresSansNumero)),
                noms))
            // Des réimpressions étrangères d'ouvrages anciens portent souvent un numéro : elles n'intéressent personne ici.
            .Where(serie => serie.Cle == cleTerme || serie.Tomes.Any(tome => tome.Isbns.Count == 0 || tome.Isbns.Any(EstIsbnFrancais)))
            .OrderByDescending(serie => serie.Cle == cleTerme)
            .ThenByDescending(serie => serie.Tomes.Count)
            .ToList();
        return AssistantCoherenceSeries.RetirerReeditions(series).Take(NombreMaximumSeries).ToList();
    }

    private static int CompterTomes(List<EditionTome> editions) => editions.Select(edition => edition.Numero).Distinct().Count();

    // Mots des noms des principaux auteurs de la série cherchée, pour préciser les recherches suivantes.
    public static string[] TrouverAuteurs(IReadOnlyList<EditionCatalogue> catalogue, string terme)
    {
        var cleTerme = AssistantTitreSerie.ConstruireCle(terme);
        var editions = ConstruireEditions(catalogue, terme).Where(edition => edition.CleSerie == cleTerme).ToList();
        return AssistantCoherenceSeries.TrouverAuteursPrincipaux(editions).Take(NombreMaximumMotsAuteurs).ToArray();
    }

    public static bool EvoqueUneSerie(IReadOnlyList<EditionCatalogue> catalogue, string terme)
    {
        var jetonsTerme = ExtraireJetonsTerme(terme);
        return ConstruireEditions(catalogue, terme).Any(edition => CorrespondAuTerme(edition, jetonsTerme));
    }

    // « Léonard le génie » : tout le nom de la série est dans la recherche, le reste est dans le titre du tome ou l'auteur.
    public static string? DevinerNomSerie(IReadOnlyList<EditionCatalogue> catalogue, string terme)
    {
        var jetonsTerme = ExtraireJetonsTerme(terme);
        var editions = ConstruireEditions(catalogue, terme).Where(edition => edition.Origine != OrigineNumero.Position).ToList();
        if (editions.Any(edition => edition.CleSerie == AssistantTitreSerie.ConstruireCle(terme)))
        {
            return null;
        }

        var nom = PlusFrequent(editions
            .Where(edition =>
            {
                var jetonsSerie = OutilsRechercheTexteLivres.ExtraireJetonsSignificatifs(edition.Serie);
                var jetonsReste = OutilsRechercheTexteLivres.ExtraireJetons($"{edition.TitreTome} {edition.Livre.AuteurTexte}");
                return jetonsSerie.Length > 0
                    && jetonsSerie.All(jeton => Contient(jetonsTerme, jeton))
                    && jetonsTerme.All(jeton => Contient(jetonsSerie, jeton) || Contient(jetonsReste, jeton));
            })
            .Select(edition => edition.CleSerie));
        return nom is null ? null : AssistantNomsSeries.TrouverNom(nom) ?? nom;
    }

    private static string[] ExtraireJetonsTerme(string terme)
    {
        var jetons = OutilsRechercheTexteLivres.ExtraireJetonsSignificatifs(terme);
        return jetons.Length > 0 ? jetons : OutilsRechercheTexteLivres.ExtraireJetons(terme);
    }

    private static IEnumerable<EditionTome> ConstruireEditions(IReadOnlyList<EditionCatalogue> catalogue, string terme)
    {
        return catalogue
            .Where(edition => EstEnFrancais(edition.Livre))
            .Select(edition => ConstruireEdition(edition, terme))
            .OfType<EditionTome>();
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
        var analyse = edition.Notice ?? AssistantTitreSerie.Analyser(edition.Livre.Titre);
        if (edition.Position is int position)
        {
            // Un recueil ou un produit dérivé porte la place d'un tome : ce n'est pas le tome lui-même.
            if (OutilsRechercheTexteLivres.ExtraireJetons(edition.Livre.Titre).Any(MotsHorsSerie.Contains))
            {
                return null;
            }

            var titre = analyse is null ? AssistantTitreSerie.RetirerNomSerie(edition.Livre.Titre, terme) : analyse.TitreTome;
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
                edition.Notice is not null ? OrigineNumero.Notice : analyse.EstExplicite ? OrigineNumero.TitreExplicite : OrigineNumero.Titre);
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
            .Select(edition => edition.Numero).Distinct().Count();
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

    private static bool NommeLaSerie(string serie, string[] jetonsTerme)
    {
        var jetonsSerie = OutilsRechercheTexteLivres.ExtraireJetons(serie);
        return jetonsTerme.Any(jeton => Contient(jetonsSerie, jeton));
    }

    private static bool Contient(string[] jetons, string recherche)
    {
        return jetons.Any(jeton => jeton.StartsWith(recherche, StringComparison.Ordinal)
            || recherche == $"{jeton}s"
            || (recherche.Length >= 5 && jeton.Length >= 5 && OutilsRechercheTexteLivres.DistanceEdition(recherche, jeton) <= 1));
    }

    private static SerieRegroupee ConstruireSerie(List<EditionTome> editions, HashSet<string> nomsUtilises)
    {
        var cle = editions[0].CleSerie;
        var nom = AssistantNomsSeries.TrouverNom(cle) ?? PlusFrequent(editions.Select(edition => edition.Serie))!;
        // L'éditeur qui publie le plus de tomes est celui de la série ; les autres publient des adaptations ou des rééditions.
        var tomesParEditeur = editions
            .GroupBy(edition => AssistantCoherenceSeries.NormaliserEditeur(edition.Livre.Editeur))
            .Where(groupe => groupe.Key.Length > 0)
            .ToDictionary(groupe => groupe.Key, groupe => CompterTomes(groupe.ToList()));
        var tomes = editions
            .GroupBy(edition => edition.Numero)
            .OrderBy(groupe => groupe.Key)
            .Select(groupe => ConstruireTome(nom, groupe.Key, groupe.ToList(), tomesParEditeur))
            .ToList();
        // Deux séries du même nom se distinguent par leur auteur.
        var nomAffiche = nomsUtilises.Add(nom) ? nom : $"{nom} ({PlusFrequent(editions.Select(edition => edition.Livre.AuteurTexte))})";
        return new SerieRegroupee(cle, nomAffiche, tomes);
    }

    private static TomeRegroupe ConstruireTome(string nomSerie, int numero, List<EditionTome> editions, Dictionary<string, int> tomesParEditeur)
    {
        int ImportanceEditeur(EditionTome edition) =>
            tomesParEditeur.GetValueOrDefault(AssistantCoherenceSeries.NormaliserEditeur(edition.Livre.Editeur));

        // Le titre vient de l'éditeur de la série, et de la majorité de ses éditions : une notice mal numérotée
        // ou une adaptation du même nom ne change pas le tome.
        var fiables = editions.Where(edition => edition.Origine != OrigineNumero.TitreInverse && edition.TitreTome is not null).ToList();
        var meilleurEditeur = fiables.Count == 0 ? 0 : fiables.Max(ImportanceEditeur);
        var estConfirme = fiables.Count(edition => edition.Origine == OrigineNumero.Notice && ImportanceEditeur(edition) == meilleurEditeur) > 1;
        var titreTome = (estConfirme ? null : fiables.Where(edition => edition.Origine == OrigineNumero.Position).Select(edition => edition.TitreTome).FirstOrDefault())
            ?? PlusFrequent(fiables.Where(edition => ImportanceEditeur(edition) == meilleurEditeur).Select(edition => edition.TitreTome))
            ?? PlusFrequent(editions.Select(edition => edition.TitreTome));
        var memeTome = editions.Where(edition => EstMemeTitre(edition.TitreTome, titreTome)).ToList();
        var retenue = memeTome
            .OrderBy(edition => edition.Origine == OrigineNumero.TitreInverse)
            .ThenByDescending(edition => edition.Origine == OrigineNumero.Position)
            .ThenByDescending(edition => EstIsbnFrancais(edition.Livre.Isbn))
            .ThenByDescending(edition => edition.Livre.Isbn is not null)
            .ThenByDescending(ImportanceEditeur)
            .ThenByDescending(edition => edition.Livre.DatePublication ?? DateTime.MinValue)
            .First();
        var isbns = memeTome.Select(edition => edition.Livre.Isbn).OfType<string>().ToHashSet();
        var titres = memeTome.Select(edition => OutilsRechercheTexteLivres.NormaliserCompact(edition.TitreTome)).Where(valeur => valeur.Length > 0).ToHashSet();
        var titre = titreTome is null ? $"{nomSerie}, tome {numero}" : $"{nomSerie}, tome {numero} : {titreTome}";

        var livre = new SuggestionLivreDto
        {
            Isbn = retenue.Livre.Isbn,
            Titre = Limiter(titre),
            AuteurTexte = Limiter(retenue.Livre.AuteurTexte),
            Description = PremiereValeur(retenue, memeTome, edition => edition.Description),
            Editeur = retenue.Livre.Editeur is null ? null : Limiter(retenue.Livre.Editeur),
            Tome = $"Tome {numero}",
            ImageUrl = PremiereValeur(retenue, memeTome, edition => edition.ImageUrl) ?? ConstruireUrlCouverture(retenue.Livre.Isbn),
            DatePublication = retenue.Livre.DatePublication,
            Langue = retenue.Livre.Langue,
        };
        return new TomeRegroupe(numero, titreTome, livre, isbns, titres, memeTome.Select(edition => edition.TitreTome).OfType<string>().ToHashSet());
    }

    // « C'est un quoi, déjà ? » et « Léonard, c'est un quoi, déjà ? » sont le même titre.
    private static bool EstMemeTitre(string? titre, string? titreReference)
    {
        var compact = OutilsRechercheTexteLivres.NormaliserCompact(titre);
        var reference = OutilsRechercheTexteLivres.NormaliserCompact(titreReference);
        return compact.Length == 0 || reference.Length == 0
            || compact.Contains(reference, StringComparison.Ordinal)
            || reference.Contains(compact, StringComparison.Ordinal);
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
            .ThenByDescending(groupe => groupe.Key!.Length)
            .Select(groupe => groupe.Key)
            .FirstOrDefault();
    }

    private static string Limiter(string valeur) => valeur.Length <= 255 ? valeur : valeur[..255];
}

internal enum OrigineNumero
{
    Position,
    Notice,
    TitreExplicite,
    Titre,
    TitreInverse,
}

internal sealed record EditionTome(SuggestionLivreDto Livre, string Serie, int Numero, string? TitreTome, OrigineNumero Origine)
{
    public string CleSerie { get; } = AssistantTitreSerie.ConstruireCle(Serie);
}

internal sealed record SerieRegroupee(string Cle, string Nom, IReadOnlyList<TomeRegroupe> Tomes);

internal sealed record TomeRegroupe(
    int Numero,
    string? Titre,
    SuggestionLivreDto Livre,
    HashSet<string> Isbns,
    HashSet<string> TitresCompacts,
    HashSet<string> Titres);
