using Bookydou.Api.Donnees;
using Bookydou.Api.Entites;

namespace Bookydou.Api.Services;

public sealed class ServiceGestionCollections
{
    public const string NomCollectionParDefaut = "Ma bibliothèque";

    private readonly BookydouDbContext _contexte;

    public ServiceGestionCollections(BookydouDbContext contexte)
    {
        _contexte = contexte;
    }

    public async Task<Collection> InitialiserCollectionParDefautAsync(
        Utilisateur utilisateur,
        CancellationToken cancellationToken)
    {
        var collection = new Collection
        {
            Nom = NomCollectionParDefaut,
            UtilisateurId = utilisateur.UtilisateurId,
            DateCreation = DateTime.UtcNow,
            DateModification = DateTime.UtcNow,
        };

        _contexte.Collections.Add(collection);
        await _contexte.SaveChangesAsync(cancellationToken);

        utilisateur.CollectionParDefautId = collection.CollectionId;
        utilisateur.CollectionParDefaut = collection;
        await _contexte.SaveChangesAsync(cancellationToken);

        return collection;
    }
}
