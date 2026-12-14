using System.Net;
using Bookydou.Api.Dtos;
using Bookydou.Api.Tests.Outils;

namespace Bookydou.Api.Tests.Collections;

public sealed class DroitsConsultationCollectionTests : IClassFixture<FabriqueApiTest>
{
    private readonly FabriqueApiTest _fabrique;

    public DroitsConsultationCollectionTests(FabriqueApiTest fabrique)
    {
        _fabrique = fabrique;
    }

    [Fact]
    public async Task ChaqueMembreVoitLaCollectionAvecSonRole()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();

        Assert.Equal("Gestion", await LireRoleAsync(partage.Proprietaire, partage.CollectionId));
        Assert.Equal("Lecture", await LireRoleAsync(partage.MembreLecture, partage.CollectionId));
        Assert.Equal("Enrichissement", await LireRoleAsync(partage.MembreEnrichissement, partage.CollectionId));
        Assert.Equal("Gestion", await LireRoleAsync(partage.MembreGestion, partage.CollectionId));
    }

    [Fact]
    public async Task UnUtilisateurExterieurNeVoitPasLaCollection()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();
        var client = _fabrique.CreerClientPour(partage.Exterieur);

        var detail = await client.GetAsync($"/api/collections/{partage.CollectionId}");
        var liste = await client.GetAsync("/api/collections").LireAsync<List<CollectionDto>>();

        Assert.Equal(HttpStatusCode.NotFound, detail.StatusCode);
        Assert.DoesNotContain(liste, collection => collection.CollectionId == partage.CollectionId);
    }

    [Fact]
    public async Task LaListeDesCollectionsIndiqueLeRoleDuMembre()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();
        var client = _fabrique.CreerClientPour(partage.MembreLecture);

        var liste = await client.GetAsync("/api/collections").LireAsync<List<CollectionDto>>();

        var collection = Assert.Single(liste, element => element.CollectionId == partage.CollectionId);
        Assert.Equal("Lecture", collection.Role);
        Assert.False(collection.EstProprietaire);
        Assert.Equal(1, collection.NombreLivres);
    }

    [Fact]
    public async Task UnVisiteurNonConnecteEstRefuse()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();

        var reponse = await _fabrique.CreateClient().GetAsync($"/api/collections/{partage.CollectionId}");

        Assert.Equal(HttpStatusCode.Unauthorized, reponse.StatusCode);
    }

    [Fact]
    public async Task UneCollectionSupprimeeNEstPlusVisible()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();
        var proprietaire = _fabrique.CreerClientPour(partage.Proprietaire);

        var suppression = await proprietaire.DeleteAsync($"/api/collections/{partage.CollectionId}");
        var proprietaireApres = await proprietaire.GetAsync($"/api/collections/{partage.CollectionId}");
        var membreApres = await _fabrique.CreerClientPour(partage.MembreLecture).GetAsync($"/api/collections/{partage.CollectionId}");

        Assert.Equal(HttpStatusCode.NoContent, suppression.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, proprietaireApres.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, membreApres.StatusCode);
    }

    private async Task<string> LireRoleAsync(int utilisateurId, int collectionId)
    {
        var detail = await _fabrique.CreerClientPour(utilisateurId)
            .GetAsync($"/api/collections/{collectionId}")
            .LireAsync<CollectionDetailDto>();
        return detail.Role;
    }
}
