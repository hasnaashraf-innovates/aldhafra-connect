using AlDhafraConnect.Api.Data;
using AlDhafraConnect.Api.Features.Businesses;
using AlDhafraConnect.Api.Infrastructure.Localization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AlDhafraConnect.Api.Features.Events;

public static class EventEndpoints
{
    public static IEndpointRouteBuilder MapEventEndpoints(this IEndpointRouteBuilder app)
    {
        // One event (for example Liwa Festival) with the published businesses shown against it.
        app.MapGet("/api/events/{slug}", GetEvent)
            .WithName("GetEvent")
            .WithTags("Events");

        return app;
    }

    private static async Task<IResult> GetEvent(
        string slug,
        [FromQuery] string? lang,
        AppDbContext db,
        CancellationToken ct)
    {
        var language = Localizer.Normalize(lang);

        var ev = await db.Events.AsNoTracking()
            .Where(e => e.IsPublished && e.Slug == slug)
            .Select(e => new { e.Id, e.Slug, e.NameEn, e.NameAr, e.DescriptionEn, e.DescriptionAr, e.NoteEn, e.NoteAr })
            .FirstOrDefaultAsync(ct);

        if (ev is null)
        {
            return Results.NotFound();
        }

        // Only published businesses are ever listed.
        var businesses = await BusinessEndpoints.ProjectSummariesAsync(
            db.Businesses.AsNoTracking()
                .Where(b => b.IsPublished && b.Events.Any(x => x.Id == ev.Id))
                .OrderBy(b => b.NameEn).ThenBy(b => b.Id),
            language, ct);

        return Results.Ok(new EventDetail(
            ev.Id,
            ev.Slug,
            Localizer.Pick(ev.NameEn, ev.NameAr, language),
            Localizer.Pick(ev.DescriptionEn, ev.DescriptionAr, language),
            Localizer.PickOptional(ev.NoteEn, ev.NoteAr, language),
            businesses));
    }
}

public sealed record EventDetail(
    int Id,
    string Slug,
    string Name,
    string Description,
    string? Note,
    IReadOnlyList<BusinessSummary> Businesses);
