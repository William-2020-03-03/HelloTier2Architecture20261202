using Radix.Maximus.Proxy;

var builder = WebApplication.CreateBuilder(args);

builder.Configuration.AddJsonFile(
    Path.Combine(AppContext.BaseDirectory, "Maximus.Protege", "appsettings.json"),
    optional: false);

var spaPage = builder.Configuration.GetRequiredSection("Spa:Pages:default");
var spaRoute = spaPage["Route"] ?? throw new InvalidOperationException("Spa:Pages:default:Route is required.");
var spaView = spaPage["PageLayout"] ?? throw new InvalidOperationException("Spa:Pages:default:PageLayout is required.");

const string sidebarClientName = "sidebar-server";
var sidebar = builder.Configuration.GetRequiredSection($"Peers:Registrations:{sidebarClientName}");
var sidebarUrl = sidebar["Url"] ?? throw new InvalidOperationException("Sidebar Server Url is required.");
var sidebarSwaggerPath = sidebar["UrlPath"] ?? throw new InvalidOperationException("Sidebar Server UrlPath is required.");

// Add services to the container.
builder.Services.AddControllersWithViews();
builder.Services.AddHttpClient(sidebarClientName, client =>
{
    client.BaseAddress = new Uri(sidebarUrl, UriKind.Absolute);
    client.Timeout = TimeSpan.FromSeconds(5);
});

var app = builder.Build();

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
}

app.UseHttpsRedirection();
app.UseRouting();

app.UseAuthorization();

app.MapStaticAssets();

await OpenApiProxyRoutes.MapGetRoutesAsync(app, sidebarClientName, sidebarSwaggerPath);

app.MapControllerRoute(
    name: "spa",
    pattern: spaRoute.TrimStart('/'),
    defaults: new { controller = "Spa", action = "Index", viewName = spaView });

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}")
    .WithStaticAssets();


app.Run();
