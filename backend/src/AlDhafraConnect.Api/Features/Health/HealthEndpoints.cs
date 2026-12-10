namespace AlDhafraConnect.Api.Features.Health;

public static class HealthEndpoints
{
    public static IEndpointRouteBuilder MapHealthEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/health", () => Results.Ok(new HealthResponse("ok", DateTimeOffset.UtcNow)))
            .WithName("GetHealth")
            .WithTags("Health");

        return app;
    }
}

public sealed record HealthResponse(string Status, DateTimeOffset TimeUtc);
