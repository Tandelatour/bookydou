using Bookydou.Api.Donnees;
using Bookydou.Api.Dtos;
using Microsoft.EntityFrameworkCore;

namespace Bookydou.Api.Services;

// Recherche par titre, auteur ou tome dans les livres déjà enregistrés par les utilisateurs de Bookydou.
// Gratuite et sans limite, elle s'enrichit à chaque livre ajouté.
public sealed class ServiceRechercheLivresLocale
{
    private const int NombreMaxResultats = 10;
    private const int NombreMaxMots = 5;
    private const int ScoreFournisseur = 120;

    private readonly BookydouDbContext _contexte;

    public ServiceRechercheLivresLocale(BookydouDbContext contexte)
    {
        _contexte = contexte;
    }

    public async Task<IReadOnlyList<SuggestionAvecScore>> RechercherAsync(
        string terme,
        CancellationToken cancellationToken)
    {
        var mots = OutilsRechercheTexteLivres.ExtraireJetonsSignificatifs(terme)
            .Take(NombreMaxMots)
            .ToArray();

        if (mots.Length == 0)
        {
            return [];
        }

        var requete = _contexte.Livres
            .AsNoTracking()
            .Include(livre => livre.Edition)
            .Where(livre => livre.DateSuppression == null);

        // Chaque mot doit apparaître dans le titre, l'auteur ou le tome ; la base ignore majuscules et accents.
        foreach (var mot in mots)
        {
            var motif = $"%{mot}%";
            requete = requete.Where(livre =>
                EF.Functions.Like(livre.Titre, motif)
                || EF.Functions.Like(livre.AuteurTexte, motif)
                || (livre.Tome != null && EF.Functions.Like(livre.Tome, motif)));
        }

        var livres = await requete
            .OrderByDescending(livre => livre.DateCreation)
            .Take(NombreMaxResultats)
            .ToListAsync(cancellationToken);

        return livres
            .Select(livre => new SuggestionAvecScore(
                new SuggestionLivreDto
                {
                    Isbn = livre.Isbn,
                    Titre = livre.Titre,
                    AuteurTexte = livre.AuteurTexte,
                    Description = livre.Description,
                    Editeur = livre.Editeur,
                    EditionNom = livre.Edition?.Nom,
                    Tome = livre.Tome,
                    ImageUrl = livre.ImageUrl,
                    DatePublication = livre.DatePublication,
                    Note = livre.Note,
                },
                ScoreFournisseur))
            .ToList();
    }
}
