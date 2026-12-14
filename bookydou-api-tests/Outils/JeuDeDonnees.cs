using Bookydou.Api.Donnees;
using Bookydou.Api.Entites;
using Microsoft.Extensions.DependencyInjection;

namespace Bookydou.Api.Tests.Outils;

// Prépare directement en base les données dont chaque test a besoin.
// Les identifiants uniques permettent à plusieurs tests de partager la même base sans se gêner.
public sealed class JeuDeDonnees
{
    private readonly IServiceProvider _services;

    public JeuDeDonnees(IServiceProvider services)
    {
        _services = services;
    }

    public static string FirebaseUid(int utilisateurId) => $"firebase-{utilisateurId}";

    public async Task<CollectionPartagee> CreerCollectionPartageeAsync()
    {
        var proprietaire = await CreerUtilisateurAsync();
        var membreLecture = await CreerUtilisateurAsync();
        var membreEnrichissement = await CreerUtilisateurAsync();
        var membreGestion = await CreerUtilisateurAsync();
        var exterieur = await CreerUtilisateurAsync();

        return await ExecuterAsync(async contexte =>
        {
            var livre = new Livre { Titre = "Livre déjà présent", AuteurTexte = "Auteur" };
            var collection = new Collection { Nom = "Collection partagée", UtilisateurId = proprietaire };
            collection.CollectionLivres.Add(new CollectionLivre { Livre = livre });
            collection.Membres.Add(new CollectionMembre { UtilisateurId = membreLecture, Role = RoleMembreCollection.Lecture });
            collection.Membres.Add(new CollectionMembre { UtilisateurId = membreEnrichissement, Role = RoleMembreCollection.Enrichissement });
            collection.Membres.Add(new CollectionMembre { UtilisateurId = membreGestion, Role = RoleMembreCollection.Gestion });
            contexte.Collections.Add(collection);
            await contexte.SaveChangesAsync();

            return new CollectionPartagee(
                collection.CollectionId,
                livre.LivreId,
                proprietaire,
                membreLecture,
                membreEnrichissement,
                membreGestion,
                exterieur);
        });
    }

    public async Task<int> CreerUtilisateurAsync()
    {
        var suffixe = Guid.NewGuid().ToString("N")[..12];
        return await ExecuterAsync(async contexte =>
        {
            var utilisateur = new Utilisateur
            {
                Email = $"{suffixe}@tests.bookydou",
                FirebaseUid = $"provisoire-{suffixe}",
                Login = $"lecteur-{suffixe}",
            };
            contexte.Utilisateurs.Add(utilisateur);
            await contexte.SaveChangesAsync();

            // L'authentification de test retrouve l'utilisateur à partir de son identifiant.
            utilisateur.FirebaseUid = FirebaseUid(utilisateur.UtilisateurId);
            await contexte.SaveChangesAsync();
            return utilisateur.UtilisateurId;
        });
    }

    public Task<int> CreerLivreAsync(string titre)
    {
        return ExecuterAsync(async contexte =>
        {
            var livre = new Livre { Titre = titre, AuteurTexte = "Auteur" };
            contexte.Livres.Add(livre);
            await contexte.SaveChangesAsync();
            return livre.LivreId;
        });
    }

    public Task<string> ObtenirLoginAsync(int utilisateurId)
    {
        return ExecuterAsync(contexte => Task.FromResult(contexte.Utilisateurs.Find(utilisateurId)!.Login));
    }

    public async Task<T> ExecuterAsync<T>(Func<BookydouDbContext, Task<T>> action)
    {
        using var portee = _services.CreateScope();
        return await action(portee.ServiceProvider.GetRequiredService<BookydouDbContext>());
    }
}

public sealed record CollectionPartagee(
    int CollectionId,
    int LivreId,
    int Proprietaire,
    int MembreLecture,
    int MembreEnrichissement,
    int MembreGestion,
    int Exterieur);
