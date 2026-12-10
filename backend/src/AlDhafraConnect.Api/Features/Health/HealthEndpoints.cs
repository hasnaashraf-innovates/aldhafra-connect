using AlDhafraConnect.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace AlDhafraConnect.Api.Features.Health;

public static class HealthEndpoints
{
    public static IEndpointRouteBuilder MapHealthEndpoints(this IEndpointRouteBuilder app)
    {
        // Liveness: does not touch the database, so it stays fast and is safe for the host's health check.
        app.MapGet("/health", () => Results.Ok(new HealthResponse("ok", DateTimeOffset.UtcNow)))
            .WithName("GetHealth")
            .WithTags("Health");

        // Readiness: reads one row from the database (also wakes the database after it has been idle).
        app.MapGet("/health/db", async (AppDbContext db, ILogger<HealthResponse> logger, CancellationToken ct) =>
            {
                try
                {
                    var sampleCategory = await db.Categories
                        .AsNoTracking()
                        .OrderBy(c => c.Id)
                        .Select(c => c.NameEn)
                        .FirstOrDefaultAsync(ct);

                    return Results.Ok(new DatabaseHealthResponse("ok", "ok", sampleCategory, DateTimeOffset.UtcNow));
                }
                catch (Exception ex)
                {
                    logger.LogError(ex, "Database health check failed");
                    return Results.Json(
                        new DatabaseHealthResponse("degraded", "unavailable", null, DateTimeOffset.UtcNow),
                        statusCode: StatusCodes.Status503ServiceUnavailable);
                }
            })
            .WithName("GetDatabaseHealth")
            .WithTags("Health");

        return app;
    }
}

public sealed record HealthResponse(string Status, DateTimeOffset TimeUtc);

public sealed record DatabaseHealthResponse(
    string Status,
    string Database,
    string? SampleCategory,
    DateTimeOffset TimeUtc);
