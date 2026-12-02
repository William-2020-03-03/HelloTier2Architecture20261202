using System.Text.Json;

namespace Radix.Maximus.Proxy;

internal static class OpenApiProxyRoutes
{
    public static async Task MapGetRoutesAsync(WebApplication app, string clientName, string swaggerPath)
    {
        var clients = app.Services.GetRequiredService<IHttpClientFactory>();
        using var client = clients.CreateClient(clientName);
        var swaggerUrl = new Uri(client.BaseAddress!, swaggerPath);

        string[] routes;
        try
        {
            using var response = await client.GetAsync(swaggerUrl);
            response.EnsureSuccessStatusCode();
            using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            routes = document.RootElement.GetProperty("paths").EnumerateObject()
                .Where(path => path.Value.TryGetProperty("get", out _))
                .Select(path => path.Name)
                .ToArray();
        }
        catch (Exception ex) when (ex is HttpRequestException or OperationCanceledException or JsonException
            or KeyNotFoundException or InvalidOperationException)
        {
            throw new InvalidOperationException($"Could not read OpenAPI routes from {swaggerUrl}. Start {clientName} first.", ex);
        }

        foreach (var route in routes)
        {
            app.MapGet(route, (HttpRequest request, CancellationToken cancellationToken) =>
                ForwardGetAsync(clients, clientName, request, cancellationToken));
            app.Logger.LogInformation("Registered GET {Route} from {SwaggerUrl}", route, swaggerUrl);
        }
    }

    private static async Task<IResult> ForwardGetAsync(
        IHttpClientFactory clients, string clientName, HttpRequest request, CancellationToken cancellationToken)
    {
        using var client = clients.CreateClient(clientName);
        // Keep the destination on the configured peer, even if the request path starts with two slashes.
        var target = "." + request.Path.ToUriComponent() + request.QueryString.ToUriComponent();
        try
        {
            using var upstream = await client.GetAsync(target, cancellationToken);
            var body = await upstream.Content.ReadAsStringAsync(cancellationToken);
            return Results.Text(body, upstream.Content.Headers.ContentType?.ToString(), statusCode: (int)upstream.StatusCode);
        }
        catch (HttpRequestException)
        {
            return Results.Problem("Sidebar Server could not be reached.", statusCode: StatusCodes.Status502BadGateway);
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            return Results.Problem("Sidebar Server timed out.", statusCode: StatusCodes.Status504GatewayTimeout);
        }
    }
}
