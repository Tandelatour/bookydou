using System.Net.Http.Json;
using Bookydou.Api.Dtos;
using Bookydou.Api.Tests.Outils;

namespace Bookydou.Api.Tests.Collections;

// Le statut lu / non lu appartient à chaque membre : ce qu'un membre coche ne change rien pour les autres.
public sealed class LectureParMembreTests : IClassFixture<FabriqueApiTest>
{
    private readonly FabriqueApiTest _fabrique;

    public LectureParMembreTests(FabriqueApiTest fabrique)
    {
        _fabrique = fabrique;
    }

    [Fact]
    public async Task MarquerUnLivreLuNeChangeRienPourLesAutresMembres()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();

        await MarquerAsync(partage.Proprietaire, partage, lu: true);

        Assert.True(await EstLuAsync(partage.Proprietaire, partage));
        Assert.False(await EstLuAsync(partage.MembreEnrichissement, partage));
        Assert.False(await EstLuAsync(partage.MembreLecture, partage));
    }

    [Fact]
    public async Task ChaqueMembreGardeSonPropreStatut()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();

        await MarquerAsync(partage.Proprietaire, partage, lu: true);
        await MarquerAsync(partage.MembreEnrichissement, partage, lu: true);
        await MarquerAsync(partage.Proprietaire, partage, lu: false);

        Assert.False(await EstLuAsync(partage.Proprietaire, partage));
        Assert.True(await EstLuAsync(partage.MembreEnrichissement, partage));
    }

    [Fact]
    public async Task LaMiseAJourGroupeeNeConcerneQueLeMembreConnecte()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();
        var demande = new MettreAJourLectureLivresCollectionDto { LivreIds = [partage.LivreId], Lu = true };

        var reponse = await _fabrique.CreerClientPour(partage.MembreGestion)
            .PatchAsJsonAsync($"/api/collections/{partage.CollectionId}/livres/lecture", demande);

        reponse.EnsureSuccessStatusCode();
        Assert.True(await EstLuAsync(partage.MembreGestion, partage));
        Assert.False(await EstLuAsync(partage.Proprietaire, partage));
    }

    [Fact]
    public async Task ToutMarquerCommeLuNeConcerneQueLeMembreConnecte()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();

        var reponse = await _fabrique.CreerClientPour(partage.MembreEnrichissement)
            .PostAsync($"/api/collections/{partage.CollectionId}/lecture/tout-lu", null);

        reponse.EnsureSuccessStatusCode();
        Assert.True(await EstLuAsync(partage.MembreEnrichissement, partage));
        Assert.False(await EstLuAsync(partage.Proprietaire, partage));
    }

    [Fact]
    public async Task LeNombreDeLivresLusEstPropreAChaqueMembre()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();

        await MarquerAsync(partage.MembreEnrichissement, partage, lu: true);

        Assert.Equal(1, await CompterLivresLusAsync(partage.MembreEnrichissement, partage));
        Assert.Equal(0, await CompterLivresLusAsync(partage.Proprietaire, partage));
    }

    [Fact]
    public async Task UnMembreEnLecturePeutMarquerUnLivrePourLuiMeme()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();

        await MarquerAsync(partage.MembreLecture, partage, lu: true);

        Assert.True(await EstLuAsync(partage.MembreLecture, partage));
        Assert.False(await EstLuAsync(partage.Proprietaire, partage));
    }

    [Fact]
    public async Task UnMembreEnLecturePeutUtiliserLaMiseAJourGroupee()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();
        var demande = new MettreAJourLectureLivresCollectionDto { LivreIds = [partage.LivreId], Lu = true };

        var reponse = await _fabrique.CreerClientPour(partage.MembreLecture)
            .PatchAsJsonAsync($"/api/collections/{partage.CollectionId}/livres/lecture", demande);

        reponse.EnsureSuccessStatusCode();
        Assert.True(await EstLuAsync(partage.MembreLecture, partage));
        Assert.False(await EstLuAsync(partage.MembreEnrichissement, partage));
    }

    [Fact]
    public async Task UnUtilisateurExterieurNePeutPasMarquerUnLivre()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();

        var reponse = await _fabrique.CreerClientPour(partage.Exterieur).PatchAsJsonAsync(
            $"/api/collections/{partage.CollectionId}/livres/{partage.LivreId}/lecture",
            new MettreAJourLectureCollectionDto { Lu = true });

        Assert.False(reponse.IsSuccessStatusCode);
        var lectures = await _fabrique.Donnees.ExecuterAsync(contexte =>
            Task.FromResult(contexte.LecturesCollectionLivres.Count(lecture => lecture.UtilisateurId == partage.Exterieur)));
        Assert.Equal(0, lectures);
    }

    private async Task MarquerAsync(int utilisateurId, CollectionPartagee partage, bool lu)
    {
        var reponse = await _fabrique.CreerClientPour(utilisateurId).PatchAsJsonAsync(
            $"/api/collections/{partage.CollectionId}/livres/{partage.LivreId}/lecture",
            new MettreAJourLectureCollectionDto { Lu = lu });
        reponse.EnsureSuccessStatusCode();
    }

    private async Task<bool> EstLuAsync(int utilisateurId, CollectionPartagee partage)
    {
        var detail = await _fabrique.CreerClientPour(utilisateurId)
            .GetAsync($"/api/collections/{partage.CollectionId}")
            .LireAsync<CollectionDetailDto>();
        return Assert.Single(detail.Livres).Lu;
    }

    private async Task<int> CompterLivresLusAsync(int utilisateurId, CollectionPartagee partage)
    {
        var liste = await _fabrique.CreerClientPour(utilisateurId)
            .GetAsync("/api/collections")
            .LireAsync<List<CollectionDto>>();
        return Assert.Single(liste, collection => collection.CollectionId == partage.CollectionId).NombreLivresLus;
    }
}
