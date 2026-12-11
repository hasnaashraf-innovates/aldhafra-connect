using AlDhafraConnect.Api.Data;
using AlDhafraConnect.Api.Infrastructure.Localization;
using Microsoft.EntityFrameworkCore;

namespace AlDhafraConnect.Api.Features.Lookups;

public static class LookupEndpoints
{
    public static IEndpointRouteBuilder MapLookupEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api").WithTags("Lookups");

        // Categories used by the browse filters.
        group.MapGet("/categories", async (string? lang, AppDbContext db, CancellationToken ct) =>
            {
                var language = Localizer.Normalize(lang);
                var rows = await db.Categories.AsNoTracking()
                    .OrderBy(c => c.Id)
                    .Select(c => new { c.Id, c.NameEn, c.NameAr })
                    .ToListAsync(ct);

                return Results.Ok(rows.Select(c =>
                    new LookupItem(c.Id, Localizer.Pick(c.NameEn, c.NameAr, language))));
            })
            .WithName("GetCategories");

        // Towns / areas used by the browse filters.
        group.MapGet("/areas", async (string? lang, AppDbContext db, CancellationToken ct) =>
            {
                var language = Localizer.Normalize(lang);
                var rows = await db.Areas.AsNoTracking()
                    .OrderBy(a => a.Id)
                    .Select(a => new { a.Id, a.NameEn, a.NameAr })
                    .ToListAsync(ct);

                return Results.Ok(rows.Select(a =>
                    new LookupItem(a.Id, Localizer.Pick(a.NameEn, a.NameAr, language))));
            })
            .WithName("GetAreas");

        return app;
    }
}

public sealed record LookupItem(int Id, string Name);
