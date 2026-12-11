using AlDhafraConnect.Api.Data;
using AlDhafraConnect.Api.Features.Businesses;
using AlDhafraConnect.Api.Features.ContactClicks;
using AlDhafraConnect.Api.Features.Health;
using AlDhafraConnect.Api.Features.Lookups;
using AlDhafraConnect.Api.Infrastructure.Database;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Hosts tell the app which port to listen on through the PORT
// environment variable. When it is set, listen on it on all interfaces.
var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(port))
{
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");
}

builder.Services.AddOpenApi();

// CORS: the Angular site is served from a different address than the API, so the API names the
// addresses allowed to read from it. Set Cors:AllowedOrigins in configuration (on a host, the
// environment variables CORS__ALLOWEDORIGINS__0, CORS__ALLOWEDORIGINS__1, ...).
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
    options.AddPolicy("Frontend", policy =>
    {
        if (allowedOrigins.Length > 0)
        {
            policy.WithOrigins(allowedOrigins).WithMethods("GET").AllowAnyHeader();
        }
    }));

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

// Development-only helper: adds clearly fake sample businesses, then exits.
if (args.Contains(SampleDataSeeder.Argument))
{
    if (!app.Environment.IsDevelopment())
    {
        Console.Error.WriteLine("Sample data can only be added in the Development environment.");
        return 1;
    }

    using var scope = app.Services.CreateScope();
    var count = await SampleDataSeeder.SeedAsync(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    Console.WriteLine($"Added {count} sample businesses (test data).");
    return 0;
}

if (app.Environment.IsDevelopment())
{
    // OpenAPI document at /openapi/v1.json, interactive Swagger UI at /swagger.
    app.MapOpenApi();
    app.UseSwaggerUI(options =>
        options.SwaggerEndpoint("/openapi/v1.json", "Al Dhafra Connect API v1"));
}

app.UseCors("Frontend");

app.MapHealthEndpoints();
app.MapLookupEndpoints();
app.MapBusinessEndpoints();
app.MapContactClickEndpoints();

app.Run();
return 0;

// Makes the entry point visible to the integration tests.
public partial class Program;
