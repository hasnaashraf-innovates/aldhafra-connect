using AlDhafraConnect.Api.Features.Health;

var builder = WebApplication.CreateBuilder(args);

// Hosts such as Render tell the app which port to listen on through the PORT
// environment variable. When it is set, listen on it on all interfaces.
var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(port))
{
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");
}

builder.Services.AddOpenApi();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    // OpenAPI document at /openapi/v1.json, interactive Swagger UI at /swagger.
    app.MapOpenApi();
    app.UseSwaggerUI(options =>
        options.SwaggerEndpoint("/openapi/v1.json", "Al Dhafra Connect API v1"));
}

app.MapHealthEndpoints();

app.Run();

// Makes the entry point visible to the integration tests.
public partial class Program;
