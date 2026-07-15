using Microsoft.AspNetCore.Mvc;

namespace Bookydou.Api.Controllers;

[ApiController]
[Route("health")]
public sealed class HealthController : ControllerBase
{
    [HttpGet]
    public IActionResult Get()
    {
        return Ok(new
        {
            status = "ok",
            service = "Bookydou API"
        });
    }
}
