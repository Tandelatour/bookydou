using Bookydou.Api.Dtos;
using Bookydou.Api.Validations;

namespace Bookydou.Api.Services;

// Écarte d'une série ce qui n'en fait pas partie : livres d'un autre auteur portant un nom proche, ISBN mal attribués, rééditions.
internal static class AssistantCoherenceSeries
{
    private const int LongueurMinimumTitre = 6;
    private const int NombreMinimumPositions = 2;

    // Le premier groupe est la série principale ; un autre auteur n'est gardé à part que s'il a lui aussi plusieurs tomes.
    // Une série sans auteur dominant (écrite par un scénariste différent à chaque tome) reste entière.
    public static List<List<EditionTome>> SeparerParAuteur(List<EditionTome> editions)
    {
        var groupes = new List<List<EditionTome>>();
        var restantes = editions;
        while (restantes.Count > 0)
        {
            var auteur = TrouverAuteursPrincipaux(restantes).FirstOrDefault();
            if (auteur is null)
            {
                return groupes.Count == 0 ? [restantes] : groupes;
            }

            // Un album repris par d'autres auteurs reste dans la série s'il partage un auteur ou l'éditeur habituel.
            var noyau = restantes.Where(edition => ExtraireAuteurs(edition.Livre).Contains(auteur)).ToList();
            var famille = noyau.SelectMany(edition => ExtraireAuteurs(edition.Livre)).ToHashSet();
            var editeurs = noyau.Select(edition => NormaliserEditeur(edition.Livre.Editeur)).Where(editeur => editeur.Length > 0).ToHashSet();
            var groupe = restantes
                .Where(edition => ExtraireAuteurs(edition.Livre).Any(famille.Contains)
                    // Un auteur écrit en japonais ne peut pas être comparé : l'éditeur habituel de la série départage
                    // « Naruto » et le manga « Zelda : Twilight Princess », homonyme des romans « Twilight ».
                    || ((edition.Origine == OrigineNumero.Notice || !edition.Livre.AuteurTexte.Any(char.IsAsciiLetter)) && editeurs.Contains(NormaliserEditeur(edition.Livre.Editeur))))
                .ToList();
            groupes.Add(groupe);
            restantes = restantes.Except(groupe).ToList();
        }

        return groupes;
    }

    // Le même album peut être rangé sous « Astérix », « Une aventure d'Astérix » ou « Astérix, la grande collection » :
    // des séries qui donnent le même titre aux mêmes numéros n'en font qu'une, sous le nom de la première.
    public static List<List<EditionTome>> Fusionner(IEnumerable<List<EditionTome>> groupes)
    {
        var series = new List<(List<EditionTome> Editions, HashSet<(int, string)> Tomes)>();
        foreach (var groupe in groupes)
        {
            var tomes = groupe
                .Select(edition => (edition.Numero, Titre: OutilsRechercheTexteLivres.NormaliserCompact(edition.TitreTome)))
                .Where(tome => tome.Titre.Length >= LongueurMinimumTitre)
                .ToHashSet();
            var nombreTomes = tomes.Select(tome => tome.Numero).Distinct().Count();
            var identique = series.FirstOrDefault(serie =>
            {
                var communs = serie.Tomes.Intersect(tomes).Select(tome => tome.Item1).Distinct().Count();
                return communs >= 2 && communs * 2 >= Math.Min(nombreTomes, serie.Tomes.Select(tome => tome.Item1).Distinct().Count());
            });
            if (identique.Editions is null)
            {
                series.Add((groupe, tomes));
                continue;
            }

            var reference = identique.Editions[0].Serie;
            identique.Editions.AddRange(groupe.Select(edition => edition with { Serie = reference }));
            identique.Tomes.UnionWith(tomes);
        }

        return series.Select(serie => serie.Editions).ToList();
    }

    // Mots des noms d'auteurs présents dans au moins la moitié des tomes, le plus fréquent d'abord.
    public static string[] TrouverAuteursPrincipaux(List<EditionTome> editions)
    {
        var nombreTomes = editions.Select(edition => edition.Numero).Distinct().Count();
        return nombreTomes < 2 ? [] : editions
            .SelectMany(edition => ExtraireAuteurs(edition.Livre).Select(auteur => (auteur, edition.Numero)))
            .Distinct()
            .GroupBy(element => element.auteur)
            .Where(groupe => groupe.Count() * 2 >= nombreTomes)
            .OrderByDescending(groupe => groupe.Count())
            .ThenByDescending(groupe => groupe.Key.Length)
            .Select(groupe => groupe.Key)
            .ToArray();
    }

    // « Léonard est toujours un génie », sans numéro, est une édition du tome 2 qui porte ce titre.
    public static List<EditionTome> RattacherSansNumero(List<EditionTome> editions, List<SuggestionLivreDto> livres)
    {
        var tomesParTitre = editions
            .Select(edition => (Titre: OutilsRechercheTexteLivres.NormaliserCompact(edition.TitreTome), Edition: edition))
            .Where(element => element.Titre.Length >= LongueurMinimumTitre)
            .GroupBy(element => element.Titre)
            .Where(groupe => groupe.Select(element => element.Edition.Numero).Distinct().Count() == 1)
            .ToDictionary(groupe => groupe.Key, groupe => groupe.First().Edition);
        var auteurs = editions.SelectMany(edition => ExtraireAuteurs(edition.Livre)).ToHashSet();
        var rattachees = livres
            .Where(livre => ExtraireAuteurs(livre).Any(auteurs.Contains))
            .Select(livre => tomesParTitre.TryGetValue(OutilsRechercheTexteLivres.NormaliserCompact(livre.Titre), out var tome)
                ? tome with { Livre = livre, Origine = OrigineNumero.Titre }
                : null)
            .OfType<EditionTome>();
        return editions.Concat(rattachees).ToList();
    }

    // Certaines séries sont découpées autrement en France (« Le Trône de fer » a bien plus de tomes que l'original) :
    // si les titres français vont nettement plus loin, seule leur numérotation compte. Sinon, celle de la série fait foi.
    public static List<EditionTome> HarmoniserNumerotation(List<EditionTome> editions, string cleTerme)
    {
        var positions = editions.Where(edition => edition.Origine == OrigineNumero.Position).ToList();
        if (positions.Select(edition => edition.Numero).Distinct().Count() < NombreMinimumPositions)
        {
            return editions;
        }

        var dernierePosition = positions.Max(edition => edition.Numero);
        var numerosAuDela = editions
            .Where(edition => edition.CleSerie == cleTerme && edition.Numero > dernierePosition)
            .Select(edition => edition.Numero)
            .ToHashSet();
        if (numerosAuDela.Count > dernierePosition)
        {
            return editions.Except(positions).ToList();
        }

        // Des numéros qui se suivent sont des tomes parus depuis (« Blake et Mortimer » 22 à 31) ; un numéro isolé est
        // plutôt un livre dérivé mal classé (« Harry Potter et l'enfant maudit », volume 8).
        return numerosAuDela.Contains(dernierePosition + 1) && numerosAuDela.Contains(dernierePosition + 2)
            ? editions
            : editions.Where(edition => edition.CleSerie != cleTerme || edition.Numero <= dernierePosition).ToList();
    }

    // « Harry Potter et l'enfant maudit » n'est un « volume 8 » que dans une notice isolée. Quand la source qui connaît
    // l'ordre de la série n'a pas répondu, un dernier tome aussi peu attesté n'est pas annoncé.
    public static List<EditionTome> RetirerDerniersTomesDouteux(List<EditionTome> editions)
    {
        if (editions.Any(edition => edition.Origine == OrigineNumero.Position))
        {
            return editions;
        }

        var tomes = editions
            .GroupBy(edition => edition.Numero)
            .Select(tome => (
                Numero: tome.Key,
                EstConfirme: tome.Select(edition => (edition.Livre.Isbn, edition.Livre.Editeur, edition.Livre.DatePublication)).Distinct().Count() > 1))
            .ToList();
        var confirmes = tomes.Where(tome => tome.EstConfirme).Select(tome => tome.Numero).ToList();
        // Une série peu cataloguée n'a souvent qu'une notice par tome : cela n'y prouve rien.
        return confirmes.Count * 2 <= tomes.Count
            ? editions
            : editions.Where(edition => edition.Numero <= confirmes.Max()).ToList();
    }

    // Les catalogues attribuent parfois le même ISBN à deux tomes : il ne reste qu'à celui que le plus de notices confirment.
    public static List<EditionTome> AttribuerIsbns(List<EditionTome> editions)
    {
        var normalisees = editions.Select(edition => edition with { Livre = AvecIsbn(edition.Livre, NormaliserIsbn(edition.Livre.Isbn)) }).ToList();
        var numeroParIsbn = normalisees
            .Where(edition => edition.Livre.Isbn is not null)
            .GroupBy(edition => edition.Livre.Isbn!)
            .ToDictionary(groupe => groupe.Key, groupe =>
            {
                var tomes = groupe.GroupBy(edition => edition.Numero).OrderByDescending(tome => tome.Count()).ToList();
                return tomes.Count == 1 || tomes[0].Count() > tomes[1].Count() ? tomes[0].Key : (int?)null;
            });
        return normalisees
            .Select(edition => edition.Livre.Isbn is null || numeroParIsbn[edition.Livre.Isbn] == edition.Numero
                ? edition
                : edition with { Livre = AvecIsbn(edition.Livre, null) })
            .ToList();
    }

    // « La collection Léonard » republie les mêmes albums sous d'autres numéros : elle ferait doublon avec la série.
    public static IEnumerable<SerieRegroupee> RetirerReeditions(IReadOnlyList<SerieRegroupee> series)
    {
        var titresGardes = new HashSet<string>();
        foreach (var serie in series)
        {
            var titres = serie.Tomes.Where(tome => tome.TitresCompacts.Count > 0).ToList();
            if (titres.Count > 0 && titres.Count(tome => tome.TitresCompacts.Any(titresGardes.Contains)) * 2 > serie.Tomes.Count)
            {
                continue;
            }

            titresGardes.UnionWith(titres.SelectMany(tome => tome.TitresCompacts).Where(titre => titre.Length >= LongueurMinimumTitre));
            yield return serie;
        }
    }

    public static HashSet<string> ExtraireAuteurs(SuggestionLivreDto livre)
    {
        return OutilsRechercheTexteLivres.ExtraireJetonsSignificatifs(livre.AuteurTexte).Where(jeton => jeton.Length > 2).ToHashSet();
    }

    public static string NormaliserEditeur(string? editeur)
    {
        return string.Join(' ', OutilsRechercheTexteLivres.ExtraireJetonsSignificatifs(editeur).Where(jeton => jeton is not ("editions" or "ed")));
    }

    private static string? NormaliserIsbn(string? isbn) => ValidationIsbn.EstValide(isbn) ? ValidationIsbn.ConvertirEn13(isbn!) : null;

    private static SuggestionLivreDto AvecIsbn(SuggestionLivreDto livre, string? isbn)
    {
        return livre.Isbn == isbn ? livre : new SuggestionLivreDto
        {
            Isbn = isbn,
            Titre = livre.Titre,
            AuteurTexte = livre.AuteurTexte,
            Description = livre.Description,
            Editeur = livre.Editeur,
            EditionNom = livre.EditionNom,
            Tome = livre.Tome,
            ImageUrl = livre.ImageUrl,
            DatePublication = livre.DatePublication,
            Langue = livre.Langue,
        };
    }
}
