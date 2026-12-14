using System.Net;
using System.Net.Http.Json;
using Bookydou.Api.Dtos;
using Bookydou.Api.Entites;
using Bookydou.Api.Tests.Outils;

namespace Bookydou.Api.Tests.Collections;

public sealed class DroitsGestionCollectionTests : IClassFixture<FabriqueApiTest>
{
    private readonly FabriqueApiTest _fabrique;

    public DroitsGestionCollectionTests(FabriqueApiTest fabrique)
    {
        _fabrique = fabrique;
    }

    [Fact]
    public async Task SeulUnGestionnairePeutRenommerLaCollection()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();
        var demande = new ModifierCollectionDto { Nom = "Nouveau nom" };
        var adresse = $"/api/collections/{partage.CollectionId}";

        var lecture = await _fabrique.CreerClientPour(partage.MembreLecture).PatchAsJsonAsync(adresse, demande);
        var enrichissement = await _fabrique.CreerClientPour(partage.MembreEnrichissement).PatchAsJsonAsync(adresse, demande);
        var gestion = await _fabrique.CreerClientPour(partage.MembreGestion).PatchAsJsonAsync(adresse, demande);

        Assert.Equal(HttpStatusCode.Forbidden, lecture.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, enrichissement.StatusCode);
        Assert.Equal(HttpStatusCode.OK, gestion.StatusCode);
    }

    [Fact]
    public async Task UnMembreEnEnrichissementNePeutPasSupprimerLaCollection()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();

        var reponse = await _fabrique.CreerClientPour(partage.MembreEnrichissement)
            .DeleteAsync($"/api/collections/{partage.CollectionId}");
        var apres = await _fabrique.CreerClientPour(partage.Proprietaire)
            .GetAsync($"/api/collections/{partage.CollectionId}");

        Assert.Equal(HttpStatusCode.Forbidden, reponse.StatusCode);
        Assert.Equal(HttpStatusCode.OK, apres.StatusCode);
    }

    [Fact]
    public async Task SeulUnGestionnaireVoitLesMembres()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();
        var adresse = $"/api/collections/{partage.CollectionId}/partage/membres";

        var lecture = await _fabrique.CreerClientPour(partage.MembreLecture).GetAsync(adresse);
        var enrichissement = await _fabrique.CreerClientPour(partage.MembreEnrichissement).GetAsync(adresse);
        var membres = await _fabrique.CreerClientPour(partage.MembreGestion).GetAsync(adresse).LireAsync<List<CollectionMembreDto>>();

        Assert.Equal(HttpStatusCode.Forbidden, lecture.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, enrichissement.StatusCode);
        Assert.Equal(3, membres.Count);
    }

    [Fact]
    public async Task UnMembreEnEnrichissementNePeutPasInviter()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();
        var demande = new InviterUtilisateurCollectionDto
        {
            Login = await _fabrique.Donnees.ObtenirLoginAsync(partage.Exterieur),
            Role = RoleMembreCollection.Gestion,
        };

        var reponse = await _fabrique.CreerClientPour(partage.MembreEnrichissement)
            .PostAsJsonAsync($"/api/collections/{partage.CollectionId}/partage/invitations", demande);

        Assert.Equal(HttpStatusCode.Forbidden, reponse.StatusCode);
    }

    [Fact]
    public async Task UneInvitationAccepteeDonneLeRoleChoisi()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();
        var demande = new InviterUtilisateurCollectionDto
        {
            Login = await _fabrique.Donnees.ObtenirLoginAsync(partage.Exterieur),
            Role = RoleMembreCollection.Lecture,
        };
        var invite = _fabrique.CreerClientPour(partage.Exterieur);

        var invitation = await _fabrique.CreerClientPour(partage.MembreGestion)
            .PostAsJsonAsync($"/api/collections/{partage.CollectionId}/partage/invitations", demande)
            .LireAsync<InvitationCollectionDto>();
        var acceptation = await invite.PostAsync($"/api/collections/invitations/{invitation.InvitationCollectionId}/accepter", null);
        var detail = await invite.GetAsync($"/api/collections/{partage.CollectionId}").LireAsync<CollectionDetailDto>();

        Assert.Equal(HttpStatusCode.NoContent, acceptation.StatusCode);
        Assert.Equal("Lecture", detail.Role);
    }

    [Fact]
    public async Task UnAutreUtilisateurNePeutPasAccepterUneInvitationQuiNeLuiEstPasDestinee()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();
        var intrus = await _fabrique.Donnees.CreerUtilisateurAsync();
        var demande = new InviterUtilisateurCollectionDto
        {
            Login = await _fabrique.Donnees.ObtenirLoginAsync(partage.Exterieur),
            Role = RoleMembreCollection.Gestion,
        };

        var invitation = await _fabrique.CreerClientPour(partage.Proprietaire)
            .PostAsJsonAsync($"/api/collections/{partage.CollectionId}/partage/invitations", demande)
            .LireAsync<InvitationCollectionDto>();
        var client = _fabrique.CreerClientPour(intrus);
        var acceptation = await client.PostAsync($"/api/collections/invitations/{invitation.InvitationCollectionId}/accepter", null);
        var detail = await client.GetAsync($"/api/collections/{partage.CollectionId}");

        Assert.Equal(HttpStatusCode.NotFound, acceptation.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, detail.StatusCode);
    }

    [Fact]
    public async Task SeulUnGestionnairePeutChangerLeRoleDUnMembre()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();
        var adresse = $"/api/collections/{partage.CollectionId}/partage/membres/{partage.MembreLecture}";
        var demande = new ModifierMembreCollectionDto { Role = RoleMembreCollection.Gestion };

        var parEnrichissement = await _fabrique.CreerClientPour(partage.MembreEnrichissement).PatchAsJsonAsync(adresse, demande);
        var parLuiMeme = await _fabrique.CreerClientPour(partage.MembreLecture).PatchAsJsonAsync(adresse, demande);
        var roleApresRefus = await LireRoleAsync(partage.MembreLecture, partage.CollectionId);
        var parGestion = await _fabrique.CreerClientPour(partage.MembreGestion).PatchAsJsonAsync(adresse, demande);

        Assert.Equal(HttpStatusCode.Forbidden, parEnrichissement.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, parLuiMeme.StatusCode);
        Assert.Equal("Lecture", roleApresRefus);
        Assert.Equal(HttpStatusCode.OK, parGestion.StatusCode);
        Assert.Equal("Gestion", await LireRoleAsync(partage.MembreLecture, partage.CollectionId));
    }

    [Fact]
    public async Task UnMembreRetireNAccedePlusALaCollection()
    {
        var partage = await _fabrique.Donnees.CreerCollectionPartageeAsync();
        var adresse = $"/api/collections/{partage.CollectionId}/partage/membres/{partage.MembreEnrichissement}";

        var parLecture = await _fabrique.CreerClientPour(partage.MembreLecture).DeleteAsync(adresse);
        var parGestion = await _fabrique.CreerClientPour(partage.MembreGestion).DeleteAsync(adresse);
        var apres = await _fabrique.CreerClientPour(partage.MembreEnrichissement)
            .GetAsync($"/api/collections/{partage.CollectionId}");

        Assert.Equal(HttpStatusCode.Forbidden, parLecture.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, parGestion.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, apres.StatusCode);
    }

    private async Task<string> LireRoleAsync(int utilisateurId, int collectionId)
    {
        var detail = await _fabrique.CreerClientPour(utilisateurId)
            .GetAsync($"/api/collections/{collectionId}")
            .LireAsync<CollectionDetailDto>();
        return detail.Role;
    }
}
