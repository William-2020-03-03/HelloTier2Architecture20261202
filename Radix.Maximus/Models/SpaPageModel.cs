namespace Radix.Maximus.Models;

public sealed record SpaPageModel(string[] Scripts, LazyModuleRegistration[] LazyModules);

public sealed record LazyModuleRegistration(string Id, string? RoutePath, string RemoteEntry, string? ExposedModule);
