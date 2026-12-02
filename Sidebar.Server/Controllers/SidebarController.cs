using Microsoft.AspNetCore.Mvc;

namespace Sidebar.Server.Controllers;

[ApiController]
[Route("f/sidebar")]
public sealed class SidebarController : ControllerBase
{
    [HttpGet("hello")]
    [Produces("text/plain")]
    [ProducesResponseType<string>(StatusCodes.Status200OK)]
    public ContentResult GetHello()
    {
        return Content("Hello World", "text/plain; charset=utf-8");
    }
}
