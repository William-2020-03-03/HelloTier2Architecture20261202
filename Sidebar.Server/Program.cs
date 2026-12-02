var builder = WebApplication.CreateBuilder(args);
builder.Services.AddOpenApi();

var app = builder.Build();

app.MapGet("/f/sidebar/hello", () => Results.Text("Hello World"));
app.MapOpenApi("/swagger/{documentName}/swagger.json");

app.Run();
