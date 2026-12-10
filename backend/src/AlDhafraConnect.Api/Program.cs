using AlDhafraConnect.Api.Data;
using AlDhafraConnect.Api.Features.Health;
using AlDhafraConnect.Api.Infrastructure.Database;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Hosts such as Render tell the app which port to listen on through the PORT
// environment variable. When it is set, listen on it on all interfaces.
var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(port))
{
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");
}

builder.Services.AddOpenApi();

// Database: PostgreSQL on Neon. The connection string comes from configuration
// (user-secrets locally; environment variable ConnectionStrings__Default on the host).
builder.Services.AddDbContext<AppDbContext>(options =>
{
    var raw = builder.Configuration.GetConnectionString("Default");
    if (string.IsNullOrWhiteSpace(raw))
    {
        throw new InvalidOperationException(
            "Connection string 'ConnectionStrings:Default' is not configured.");
    }

    options.UseNpgsql(
        ConnectionStringConverter.ToNpgsql(raw),
        npgsql => npgsql.EnableRetryOnFailure(
            maxRetryCount: 5,
            maxRetryDelay: TimeSpan.FromSeconds(10),
            errorCodesToAdd: null));
});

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
