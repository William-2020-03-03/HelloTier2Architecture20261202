using Microsoft.AspNetCore.Mvc;
using Radix.Maximus.Models;

namespace Radix.Maximus.Controllers;

public sealed class SpaController(IConfiguration configuration) : Controller
{
    [HttpGet]
    public IActionResult Index([FromRoute] string? viewName)
    {
        if (viewName is null)
        {
            return NotFound();
        }

        var page = configuration.GetRequiredSection("Spa:Pages:default");
        var scripts = page.GetSection("StaticFiles").Get<string[]>() ?? [];
        var moduleIds = page.GetSection("LazyModules").Get<string[]>() ?? [];
        var modules = configuration.GetSection("Spa:Modules");
        var lazyModules = moduleIds.Select(id =>
        {
            var module = modules.GetRequiredSection(id);
            var remoteEntry = module["RemoteEntry"] ?? throw new InvalidOperationException($"RemoteEntry is required for {id}.");
            return new LazyModuleRegistration(id, module["RoutePath"], remoteEntry, module["ExposedModule"]);
        }).ToArray();

        return View(viewName, new SpaPageModel(scripts, lazyModules));
    }
}
