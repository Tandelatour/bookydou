using System.Net;
using System.Net.Http.Json;
using Bookydou.Api.Dtos;
using Bookydou.Api.Tests.Outils;

namespace Bookydou.Api.Tests.Collections;

public sealed class DroitsEnrichissementCollectionTests : IClassFixture<FabriqueApiTest>
{
    private readonly FabriqueApiTest _fabrique;

    public DroitsEnrichissementCollectionTests(FabriqueApiTest fabrique)
    {
        _fabrique = fabrique;
    }

    [Fact]
    public async Task UnMembreEnLectureNePeutPasAjouterDeLivre()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();
        var livreId = await _fabrique.Donnees.CreerLivreAsync("Nouveau livre");

        var reponse = await AjouterLivreAsync(partage.MembreLecture, partage.CollectionId, livreId);

        Assert.Equal(HttpStatusCode.Forbidden, reponse.StatusCode);
        Assert.Equal(1, await CompterLivresAsync(partage));
    }

    [Theory]
    [InlineData(nameof(CollectionPartagee.MembreEnrichissement))]
    [InlineData(nameof(CollectionPartagee.MembreGestion))]
    [InlineData(nameof(CollectionPartagee.Proprietaire))]
    public async Task UnMembreQuiPeutEnrichirAjouteUnLivre(string membre)
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();
        var livreId = await _fabrique.Donnees.CreerLivreAsync("Nouveau livre");

        var reponse = await AjouterLivreAsync(Choisir(partage, membre), partage.CollectionId, livreId);

        Assert.Equal(HttpStatusCode.OK, reponse.StatusCode);
        Assert.Equal(2, await CompterLivresAsync(partage));
    }

    [Fact]
    public async Task UnUtilisateurExterieurNePeutPasAjouterDeLivre()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();
        var livreId = await _fabrique.Donnees.CreerLivreAsync("Nouveau livre");

        var reponse = await AjouterLivreAsync(partage.Exterieur, partage.CollectionId, livreId);

        Assert.Equal(HttpStatusCode.NotFound, reponse.StatusCode);
        Assert.Equal(1, await CompterLivresAsync(partage));
    }

    [Fact]
    public async Task UnMembreEnLectureNePeutPasCreerDeLivreDansLaCollection()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();
        var demande = new CreerLivreDto { Titre = "Livre saisi", AuteurTexte = "Auteur" };

        var reponse = await _fabrique.CreerClientPour(partage.MembreLecture)
            .PostAsJsonAsync($"/api/collections/{partage.CollectionId}/livres/creation-ou-ajout", demande);

        Assert.Equal(HttpStatusCode.Forbidden, reponse.StatusCode);
        Assert.Equal(1, await CompterLivresAsync(partage));
    }

    [Fact]
    public async Task UnMembreEnLectureNePeutPasRetirerDeLivre()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();
        var client = _fabrique.CreerClientPour(partage.MembreLecture);

        var unitaire = await client.DeleteAsync($"/api/collections/{partage.CollectionId}/livres/{partage.LivreId}");
        var groupe = await client.PostAsJsonAsync(
            $"/api/collections/{partage.CollectionId}/livres/retrait",
            new RetirerLivresCollectionDto { LivreIds = [partage.LivreId] });

        Assert.Equal(HttpStatusCode.Forbidden, unitaire.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, groupe.StatusCode);
        Assert.Equal(1, await CompterLivresAsync(partage));
    }

    [Fact]
    public async Task UnMembreEnEnrichissementRetireUnLivre()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();

        var reponse = await _fabrique.CreerClientPour(partage.MembreEnrichissement)
            .DeleteAsync($"/api/collections/{partage.CollectionId}/livres/{partage.LivreId}");

        Assert.Equal(HttpStatusCode.OK, reponse.StatusCode);
        Assert.Equal(0, await CompterLivresAsync(partage));
    }

    private Task<HttpResponseMessage> AjouterLivreAsync(int utilisateurId, int collectionId, int livreId)
    {
        return _fabrique.CreerClientPour(utilisateurId).PostAsJsonAsync(
            $"/api/collections/{collectionId}/livres",
            new AjouterLivreDansCollectionDto { LivreId = livreId });
    }

    private async Task<int> CompterLivresAsync(CollectionPartagee partage)
    {
        var detail = await _fabrique.CreerClientPour(partage.Proprietaire)
            .GetAsync($"/api/collections/{partage.CollectionId}")
            .LireAsync<CollectionDetailDto>();
        return detail.Livres.Count;
    }

    private static int Choisir(CollectionPartagee partage, string membre) => membre switch
    {
        nameof(CollectionPartagee.MembreEnrichissement) => partage.MembreEnrichissement,
        nameof(CollectionPartagee.MembreGestion) => partage.MembreGestion,
        _ => partage.Proprietaire,
    };
}
