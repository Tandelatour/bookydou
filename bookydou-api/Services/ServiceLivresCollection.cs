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

    public ServiceLivresCollection(
        BookydouDbContext contexte,
        ServiceAuthentificationUtilisateur serviceAuthentificationUtilisateur,
        ServiceAutorisationCollections serviceAutorisationCollections)
    {
        _contexte = contexte;
        _serviceAuthentificationUtilisateur = serviceAuthentificationUtilisateur;
        _serviceAutorisationCollections = serviceAutorisationCollections;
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
        var collection = await ChargerCollectionUtilisateurAsync(collectionId, utilisateurConnecte, cancellationToken, suivi: true);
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
        var collection = await ChargerCollectionUtilisateurAsync(collectionId, utilisateurConnecte, cancellationToken, suivi: true);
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
        var collection = await ChargerCollectionUtilisateurAsync(collectionId, utilisateurConnecte, cancellationToken, suivi: true);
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

        _contexte.LecturesCollectionLivres.Add(new LectureCollectionLivre
        {
            CollectionLivre = collectionLivre,
            UtilisateurId = _serviceAutorisationCollections.ObtenirUtilisateurId(utilisateurConnecte)!.Value,
        });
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
            Note = demande.Note,
            DateCreation = DateTime.UtcNow,
            DateModification = DateTime.UtcNow,
        };

        _contexte.Livres.Add(livre);

        return livre;
    }

    private async Task<Collection> ChargerCollectionUtilisateurAsync(
        int collectionId,
        System.Security.Claims.ClaimsPrincipal utilisateurConnecte,
        CancellationToken cancellationToken,
        bool suivi)
    {
        var utilisateurId = _serviceAuthentificationUtilisateur.ObtenirUtilisateurConnecteId(utilisateurConnecte);

        if (!utilisateurId.HasValue)
        {
            throw new ErreurLivresCollectionException("Connexion requise.", StatusCodes.Status401Unauthorized);
        }

        var requete = suivi
            ? _contexte.Collections.AsQueryable()
            : _contexte.Collections.AsNoTracking();

        var collection = await _serviceAutorisationCollections.ChargerAsync(collectionId, utilisateurConnecte, cancellationToken, suivi);

        return collection
            ?? throw new ErreurLivresCollectionException("Collection introuvable.", StatusCodes.Status404NotFound);
    }

    private async Task<CollectionDetailDto> RechargerCollectionAsync(
        int collectionId,
        System.Security.Claims.ClaimsPrincipal utilisateurConnecte,
        CancellationToken cancellationToken)
    {
        var collection = await ChargerCollectionUtilisateurAsync(collectionId, utilisateurConnecte, cancellationToken, suivi: false);
        return CollectionDetailDto.DepuisEntite(
            collection,
            _serviceAutorisationCollections.ObtenirUtilisateurId(utilisateurConnecte)!.Value,
            await _serviceAutorisationCollections.ObtenirCollectionParDefautIdAsync(utilisateurConnecte, cancellationToken));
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
        var edition = await _contexte.Editions.SingleOrDefaultAsync(
            element => element.Nom == nomNormalise,
            cancellationToken);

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
