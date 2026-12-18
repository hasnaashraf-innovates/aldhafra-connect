using AlDhafraConnect.Api.Data;
using AlDhafraConnect.Api.Features.Accounts;
using AlDhafraConnect.Api.Features.Businesses;
using AlDhafraConnect.Api.Features.ContactClicks;
using AlDhafraConnect.Api.Features.Events;
using AlDhafraConnect.Api.Features.Feedback;
using AlDhafraConnect.Api.Features.Health;
using AlDhafraConnect.Api.Features.Lookups;
using AlDhafraConnect.Api.Features.Stats;
using AlDhafraConnect.Api.Features.Share;
using AlDhafraConnect.Api.Infrastructure.Database;
using AlDhafraConnect.Api.Infrastructure.Import;
using AlDhafraConnect.Api.Infrastructure.Reports;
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
            policy.WithOrigins(allowedOrigins).WithMethods("GET", "POST", "PUT", "DELETE").AllowAnyHeader();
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

// Sign-in through Amazon Cognito. Only switched on when Auth:Authority and Auth:ClientId are configured
// (on a host, the environment variables AUTH__AUTHORITY and AUTH__CLIENTID). Otherwise the account endpoints
// are not mapped and the public site behaves exactly as before.
var auth = AuthSetup.Read(builder.Configuration);
if (auth is not null)
{
    builder.Services.AddCognitoAuth(auth);
}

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

// Operator helper: loads one real business (details, products, photos) from a local file that is kept
// outside the repository, uploads its photos to Cloudinary, then exits. Outside Development it needs
// an explicit --allow-production, because it writes to whichever database is configured.
if (args.Contains(BusinessImporter.Argument))
{
    var position = Array.IndexOf(args, BusinessImporter.Argument);
    var specPath = position + 1 < args.Length ? args[position + 1] : null;
    if (string.IsNullOrWhiteSpace(specPath))
    {
        Console.Error.WriteLine($"Usage: {BusinessImporter.Argument} <path-to-business.json> [{BusinessImporter.AllowProductionArgument}]");
        return 1;
    }

    if (!app.Environment.IsDevelopment() && !args.Contains(BusinessImporter.AllowProductionArgument))
    {
        Console.Error.WriteLine(
            $"Environment is {app.Environment.EnvironmentName}. Add {BusinessImporter.AllowProductionArgument} to confirm you mean to write to this database.");
        return 1;
    }

    Console.WriteLine($"Importing into the {app.Environment.EnvironmentName} configuration...");
    using var importScope = app.Services.CreateScope();
    try
    {
        return await BusinessImporter.RunAsync(
            specPath,
            importScope.ServiceProvider.GetRequiredService<AppDbContext>(),
            new CloudinaryUploader(app.Configuration));
    }
    catch (Exception ex) when (ex is InvalidOperationException or FileNotFoundException or System.Text.Json.JsonException)
    {
        Console.Error.WriteLine("Import stopped: " + ex.Message);
        return 1;
    }
}

// Operator helper: prints contact clicks per business, product, channel, source and day, then exits.
// It only reads, so it can be pointed at any configured database.
if (args.Contains(ClickReport.Argument))
{
    int? days = null;
    var daysAt = Array.IndexOf(args, ClickReport.DaysArgument);
    if (daysAt >= 0 && daysAt + 1 < args.Length && int.TryParse(args[daysAt + 1], out var parsed) && parsed > 0)
    {
        days = parsed;
    }

    using var reportScope = app.Services.CreateScope();
    Console.WriteLine(await ClickReport.BuildAsync(
        reportScope.ServiceProvider.GetRequiredService<AppDbContext>(), days));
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

if (auth is not null)
{
    app.UseAuthentication();
    app.UseAuthorization();
}

app.MapHealthEndpoints();
app.MapLookupEndpoints();
app.MapBusinessEndpoints();
app.MapEventEndpoints();
app.MapStatsEndpoints();
app.MapFeedbackReadEndpoints();
app.MapContactClickEndpoints();
app.MapProductShareEndpoints();

if (auth is not null)
{
    app.MapAccountEndpoints();
}

app.Run();
return 0;

// Makes the entry point visible to the integration tests.
public partial class Program;
