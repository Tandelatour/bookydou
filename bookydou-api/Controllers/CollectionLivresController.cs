using Bookydou.Api.Dtos;
using Bookydou.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Bookydou.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/collections/{collectionId:int}/livres")]
public sealed class CollectionLivresController : ControllerBase
{
    private readonly ServiceLivresCollection _serviceLivresCollection;

    public CollectionLivresController(ServiceLivresCollection serviceLivresCollection)
    {
        _serviceLivresCollection = serviceLivresCollection;
    }

    [HttpDelete("{livreId:int}")]
    public async Task<ActionResult<CollectionDetailDto>> RetirerLivreAsync(
        int collectionId,
        int livreId,
        CancellationToken cancellationToken)
    {
        return await ExecuterAsync(() => _serviceLivresCollection.RetirerLivreAsync(
            collectionId,
            livreId,
            User,
            cancellationToken));
    }

    [HttpPost("retrait")]
    public async Task<ActionResult<CollectionDetailDto>> RetirerLivresAsync(
        int collectionId,
        [FromBody] RetirerLivresCollectionDto demande,
        CancellationToken cancellationToken)
    {
        return await ExecuterAsync(() => _serviceLivresCollection.RetirerLivresAsync(
            collectionId,
            demande.LivreIds,
            User,
            cancellationToken));
    }

    [HttpPatch("lecture")]
    public async Task<ActionResult<CollectionDetailDto>> MettreAJourLectureAsync(
        int collectionId,
        [FromBody] MettreAJourLectureLivresCollectionDto demande,
        CancellationToken cancellationToken)
    {
        return await ExecuterAsync(() => _serviceLivresCollection.MettreAJourLectureAsync(
            collectionId,
            demande.LivreIds,
            demande.Lu,
            User,
            cancellationToken));
    }

    [HttpPost("creation-ou-ajout")]
    public async Task<ActionResult<CollectionDetailDto>> CreerOuAjouterLivreAsync(
        int collectionId,
        [FromBody] CreerLivreDto demande,
        CancellationToken cancellationToken)
    {
        return await ExecuterAsync(() => _serviceLivresCollection.CreerOuAjouterLivreAsync(
            collectionId,
            demande,
            User,
            cancellationToken));
    }

    [HttpPost("ajout-groupe")]
    public async Task<ActionResult<CollectionDetailDto>> AjouterLivresAsync(
        int collectionId,
        [FromBody] AjouterLivresCollectionDto demande,
        CancellationToken cancellationToken)
    {
        return await ExecuterAsync(() => _serviceLivresCollection.AjouterLivresAsync(
            collectionId,
            demande.Livres,
            User,
            cancellationToken));
    }

    private async Task<ActionResult<CollectionDetailDto>> ExecuterAsync(Func<Task<CollectionDetailDto>> action)
    {
        try
        {
            return Ok(await action());
        }
        catch (ErreurLivresCollectionException erreur)
        {
            return StatusCode(erreur.CodeStatut, new { message = erreur.Message });
        }
    }
}
