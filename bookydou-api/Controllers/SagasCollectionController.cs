using Bookydou.Api.Dtos;
using Bookydou.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Bookydou.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/collections/{collectionId:int}/sagas")]
public sealed class SagasCollectionController(ServiceSagasCollection serviceSagasCollection) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<SagasCollectionDto>> ListerAsync(int collectionId, CancellationToken cancellationToken)
    {
        var sagas = await serviceSagasCollection.ListerAsync(collectionId, User, cancellationToken);
        return sagas is null ? NotFound(new { message = "Collection introuvable." }) : Ok(sagas);
    }
}
