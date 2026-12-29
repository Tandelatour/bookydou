using Bookydou.Api.Donnees;
using Bookydou.Api.Dtos;
using Bookydou.Api.Entites;
using Bookydou.Api.Validations;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;

namespace Bookydou.Api.Services;

public sealed class ServiceLivresCollection
{
    private readonly BookydouDbContext _contexte;
    private readonly ServiceAuthentificationUtilisateur _serviceAuthentificationUtilisateur;
    private readonly ServiceAutorisationCollections _serviceAutorisationCollections;
    private readonly ServiceFichesLivres _serviceFichesLivres;

    public ServiceLivresCollection(
        BookydouDbContext contexte,
        ServiceAuthentificationUtilisateur serviceAuthentificationUtilisateur,
        ServiceAutorisationCollections serviceAutorisationCollections,
        ServiceFichesLivres serviceFichesLivres)
    {
        _contexte = contexte;
        _serviceAuthentificationUtilisateur = serviceAuthentificationUtilisateur;
        _serviceAutorisationCollections = serviceAutorisationCollections;
        _serviceFichesLivres = serviceFichesLivres;
    }

    public async Task<CollectionDetailDto> RetirerLivreAsync(
        int collectionId,
        int livreId,
        System.Security.Claims.ClaimsPrincipal utilisateurConnecte,
        CancellationToken cancellationToken)
    {
        return await RetirerLivresAsync(collectionId, [livreId], utilisateurConnecte, cancellationToken);
    }

    public async Task<CollectionDetailDto> RetirerLivresAsync(
        int collectionId,
        IReadOnlyList<int> livreIds,
        System.Security.Claims.ClaimsPrincipal utilisateurConnecte,
        CancellationToken cancellationToken)
    {
        var collection = await ChargerCollectionUtilisateurAsync(collectionId, utilisateurConnecte, cancellationToken);
        await VerifierEnrichissementAsync(collectionId, utilisateurConnecte, cancellationToken);
        var livreIdsUniques = NormaliserLivreIds(livreIds);
        var elementsARetirer = collection.CollectionLivres
            .Where(element => livreIdsUniques.Contains(element.LivreId))
            .ToList();

        if (elementsARetirer.Count == 0)
        {
            throw new ErreurLivresCollectionException("Aucun livre selectionne n'est present dans cette collection.", StatusCodes.Status404NotFound);
        }

        _contexte.CollectionLivres.RemoveRange(elementsARetirer);
        collection.DateModification = DateTime.UtcNow;
        await _contexte.SaveChangesAsync(cancellationToken);

        return await RechargerCollectionAsync(collectionId, utilisateurConnecte, cancellationToken);
    }

    public async Task<CollectionDetailDto> MettreAJourLectureAsync(
        int collectionId,
        IReadOnlyList<int> livreIds,
        bool lu,
        System.Security.Claims.ClaimsPrincipal utilisateurConnecte,
        CancellationToken cancellationToken)
    {
        // Le statut de lecture est personnel : être membre de la collection suffit, quel que soit le rôle.
        var collection = await ChargerCollectionUtilisateurAsync(collectionId, utilisateurConnecte, cancellationToken);
        var livreIdsUniques = NormaliserLivreIds(livreIds);
        var elementsAModifier = collection.CollectionLivres
            .Where(element => livreIdsUniques.Contains(element.LivreId))
            .ToList();

        if (elementsAModifier.Count == 0)
        {
            throw new ErreurLivresCollectionException("Aucun livre selectionne n'est present dans cette collection.", StatusCodes.Status404NotFound);
        }

        foreach (var element in elementsAModifier)
        {
            var utilisateurId = _serviceAutorisationCollections.ObtenirUtilisateurId(utilisateurConnecte)!.Value;
            var lecture = element.Lectures.FirstOrDefault(element => element.UtilisateurId == utilisateurId);
            if (lecture is null)
            {
                lecture = new LectureCollectionLivre { CollectionId = collectionId, LivreId = element.LivreId, UtilisateurId = utilisateurId };
                _contexte.LecturesCollectionLivres.Add(lecture);
            }
            lecture.Lu = lu;
            lecture.DateModification = DateTime.UtcNow;
        }

        collection.DateModification = DateTime.UtcNow;
        await _contexte.SaveChangesAsync(cancellationToken);

        return await RechargerCollectionAsync(collectionId, utilisateurConnecte, cancellationToken);
    }

    public async Task<CollectionDetailDto> CreerOuAjouterLivreAsync(
        int collectionId,
        CreerLivreDto demande,
        System.Security.Claims.ClaimsPrincipal utilisateurConnecte,
        CancellationToken cancellationToken)
    {
        var collection = await ChargerCollectionUtilisateurAsync(collectionId, utilisateurConnecte, cancellationToken);
        await VerifierEnrichissementAsync(collectionId, utilisateurConnecte, cancellationToken);
        var isbnNormalise = ValidationIsbn.NormaliserFacultatif(demande.Isbn);

        if (isbnNormalise is not null && !ValidationIsbn.EstValide(isbnNormalise))
        {
            throw new ErreurLivresCollectionException("Veuillez entrer un ISBN valide.", StatusCodes.Status400BadRequest);
        }

        // Sans ISBN, rien ne permet de reconnaître un livre déjà connu : on crée toujours une nouvelle fiche.
        var livre = isbnNormalise is null
            ? null
            : await _contexte.Livres
                .Include(element => element.Edition)
                .SingleOrDefaultAsync(element => element.Isbn == isbnNormalise && element.DateSuppression == null, cancellationToken);

        if (livre is null)
        {
            livre = await CreerLivreAsync(isbnNormalise, demande, cancellationToken);
        }

        if (collection.CollectionLivres.Any(element => element.LivreId == livre.LivreId))
        {
            throw new ErreurLivresCollectionException("Ce livre est deja present dans la collection.", StatusCodes.Status409Conflict);
        }

        var collectionLivre = new CollectionLivre
        {
            CollectionId = collection.CollectionId,
            Livre = livre,
            DateCreation = DateTime.UtcNow,
        };
        collection.CollectionLivres.Add(collectionLivre);

        var utilisateurId = _serviceAutorisationCollections.ObtenirUtilisateurId(utilisateurConnecte)!.Value;
        await _serviceFichesLivres.PreparerNoteAjoutAsync(livre, utilisateurId, demande.Note, cancellationToken);

        _contexte.LecturesCollectionLivres.Add(new LectureCollectionLivre
        {
            CollectionLivre = collectionLivre,
            UtilisateurId = utilisateurId,
        });
        collection.DateModification = DateTime.UtcNow;

        await _contexte.SaveChangesAsync(cancellationToken);

        return await RechargerCollectionAsync(collectionId, utilisateurConnecte, cancellationToken);
    }

    // Ajoute plusieurs tomes en une seule fois. Ceux déjà présents sont ignorés, pour qu'un double envoi ne gêne pas.
    public async Task<CollectionDetailDto> AjouterLivresAsync(
        int collectionId,
        IReadOnlyList<CreerLivreDto> demandes,
        System.Security.Claims.ClaimsPrincipal utilisateurConnecte,
        CancellationToken cancellationToken)
    {
        var collection = await ChargerCollectionUtilisateurAsync(collectionId, utilisateurConnecte, cancellationToken);
        await VerifierEnrichissementAsync(collectionId, utilisateurConnecte, cancellationToken);
        var demandesUniques = demandes
            .Select(demande => (Isbn: ValidationIsbn.NormaliserFacultatif(demande.Isbn), Demande: demande))
            .DistinctBy(element => element.Isbn ?? $"{element.Demande.Titre.Trim()}|{element.Demande.Tome}")
            .ToList();

        if (demandesUniques.Any(element => element.Isbn is not null && !ValidationIsbn.EstValide(element.Isbn)))
        {
            throw new ErreurLivresCollectionException("Veuillez entrer un ISBN valide.", StatusCodes.Status400BadRequest);
        }

        var isbns = demandesUniques.Select(element => element.Isbn).OfType<string>().ToList();
        var livresConnus = await _contexte.Livres
            .Where(livre => livre.Isbn != null && isbns.Contains(livre.Isbn) && livre.DateSuppression == null)
            .Select(livre => new { Isbn = livre.Isbn!, livre.LivreId })
            .ToDictionaryAsync(livre => livre.Isbn, livre => livre.LivreId, StringComparer.Ordinal, cancellationToken);
        var livreIdsPresents = collection.CollectionLivres.Select(element => element.LivreId).ToHashSet();
        var titresPresentsSansIsbn = await _contexte.CollectionLivres
            .Where(element => element.CollectionId == collectionId && element.Livre.Isbn == null)
            .Select(element => element.Livre.Titre)
            .ToListAsync(cancellationToken);
        var utilisateurId = _serviceAutorisationCollections.ObtenirUtilisateurId(utilisateurConnecte)!.Value;

        foreach (var (isbn, demande) in demandesUniques)
        {
            if (isbn is null && titresPresentsSansIsbn.Contains(demande.Titre.Trim(), StringComparer.OrdinalIgnoreCase))
            {
                continue;
            }

            var collectionLivre = new CollectionLivre { CollectionId = collectionId, DateCreation = DateTime.UtcNow };
            if (isbn is not null && livresConnus.TryGetValue(isbn, out var livreId))
            {
                if (!livreIdsPresents.Add(livreId))
                {
                    continue;
                }

                collectionLivre.LivreId = livreId;
            }
            else
            {
                collectionLivre.Livre = await CreerLivreAsync(isbn, demande, cancellationToken);
            }

            collection.CollectionLivres.Add(collectionLivre);
            _contexte.LecturesCollectionLivres.Add(new LectureCollectionLivre
            {
                CollectionLivre = collectionLivre,
                UtilisateurId = utilisateurId,
            });
        }

        collection.DateModification = DateTime.UtcNow;
        await _contexte.SaveChangesAsync(cancellationToken);

        return await RechargerCollectionAsync(collectionId, utilisateurConnecte, cancellationToken);
    }

    private async Task<Livre> CreerLivreAsync(
        string? isbnNormalise,
        CreerLivreDto demande,
        CancellationToken cancellationToken)
    {
        var edition = await TrouverOuCreerEditionAsync(demande.EditionNom, cancellationToken);
        var livre = new Livre
        {
            Isbn = isbnNormalise,
            Titre = demande.Titre.Trim(),
            AuteurTexte = demande.AuteurTexte.Trim(),
            Description = demande.Description?.Trim(),
            Editeur = demande.Editeur?.Trim(),
            Edition = edition,
            Tome = demande.Tome?.Trim(),
            ImageUrl = demande.ImageUrl?.Trim(),
            DatePublication = demande.DatePublication,
            DateCreation = DateTime.UtcNow,
            DateModification = DateTime.UtcNow,
        };

        _contexte.Livres.Add(livre);

        return livre;
    }

    private async Task<Collection> ChargerCollectionUtilisateurAsync(
        int collectionId,
        System.Security.Claims.ClaimsPrincipal utilisateurConnecte,
        CancellationToken cancellationToken)
    {
        var utilisateurId = _serviceAuthentificationUtilisateur.ObtenirUtilisateurConnecteId(utilisateurConnecte);

        if (!utilisateurId.HasValue)
        {
            throw new ErreurLivresCollectionException("Connexion requise.", StatusCodes.Status401Unauthorized);
        }

        var collection = await _serviceAutorisationCollections.ChargerAsync(collectionId, utilisateurConnecte, cancellationToken);

        return collection
            ?? throw new ErreurLivresCollectionException("Collection introuvable.", StatusCodes.Status404NotFound);
    }

    private async Task<CollectionDetailDto> RechargerCollectionAsync(
        int collectionId,
        System.Security.Claims.ClaimsPrincipal utilisateurConnecte,
        CancellationToken cancellationToken)
    {
        return await _serviceAutorisationCollections.ChargerDetailAsync(collectionId, utilisateurConnecte, cancellationToken)
            ?? throw new ErreurLivresCollectionException("Collection introuvable.", StatusCodes.Status404NotFound);
    }

    private async Task VerifierEnrichissementAsync(int collectionId, System.Security.Claims.ClaimsPrincipal utilisateurConnecte, CancellationToken cancellationToken)
    {
        var role = await _serviceAutorisationCollections.ObtenirRoleAsync(collectionId, utilisateurConnecte, cancellationToken);
        if (!role.HasValue || !ServiceAutorisationCollections.PeutEnrichir(role.Value))
        {
            throw new ErreurLivresCollectionException("Vous n'avez pas les droits pour modifier cette collection.", StatusCodes.Status403Forbidden);
        }
    }

    private async Task<Edition?> TrouverOuCreerEditionAsync(string? nomEdition, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(nomEdition))
        {
            return null;
        }

        var nomNormalise = nomEdition.Trim();
        // Lors d'un ajout groupé, l'édition peut avoir été créée par un livre précédent sans être encore enregistrée.
        var edition = _contexte.Editions.Local.FirstOrDefault(element => element.Nom == nomNormalise)
            ?? await _contexte.Editions.SingleOrDefaultAsync(element => element.Nom == nomNormalise, cancellationToken);

        if (edition is not null)
        {
            return edition;
        }

        edition = new Edition { Nom = nomNormalise };
        _contexte.Editions.Add(edition);

        return edition;
    }

    private static IReadOnlySet<int> NormaliserLivreIds(IReadOnlyList<int> livreIds)
    {
        var livreIdsUniques = livreIds
            .Where(livreId => livreId > 0)
            .ToHashSet();

        if (livreIdsUniques.Count == 0)
        {
            throw new ErreurLivresCollectionException("Selectionnez au moins un livre.", StatusCodes.Status400BadRequest);
        }

        return livreIdsUniques;
    }
}
