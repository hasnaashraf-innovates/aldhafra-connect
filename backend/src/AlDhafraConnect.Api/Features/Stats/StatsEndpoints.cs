using AlDhafraConnect.Api.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AlDhafraConnect.Api.Features.Stats;

public sealed record NameCount(string Name, int Count);

public sealed record DayCount(string Day, int Count);

/// <summary>The Liwa Festival pilot figures. Counts are contact taps, never confirmed messages or sales.</summary>
public sealed record FestivalStats(
    string Name,
    IReadOnlyList<string> ListedBusinesses,
    int ContactsFromFestivalPage,
    int ContactsFromFestivalQr,
    int ContactsToListedBusinesses,
    IReadOnlyList<NameCount> QrByBusiness);

public sealed record PilotStats(
    DateTimeOffset GeneratedAt,
    int? Days,
    int PublishedBusinesses,
    int PublishedProducts,
    int TotalContacts,
    int ContactsWhatsApp,
    int ContactsInstagram,
    IReadOnlyList<NameCount> ByBusiness,
    IReadOnlyList<NameCount> TopProducts,
    IReadOnlyList<NameCount> ByArrival,
    IReadOnlyList<DayCount> ByDay,
    FestivalStats? Festival);

/// <summary>One recorded contact tap, reduced to what the dashboard needs. No personal data.</summary>
public sealed record StatRow(int BusinessId, string Business, string? Product, string Channel, string? Source, DateTimeOffset ClickedAt);

public static class StatsEndpoints
{
    public const string FestivalSlug = "liwa-festival";

    public static IEndpointRouteBuilder MapStatsEndpoints(this IEndpointRouteBuilder app)
    {
        // Aggregated contact counts for the pilot dashboard. Only totals are returned: no visitor data exists to return.
        app.MapGet("/api/stats/pilot", GetPilotStats)
            .WithName("GetPilotStats")
            .WithTags("Stats");

        return app;
    }

    private static async Task<IResult> GetPilotStats([FromQuery] int? days, [FromQuery] bool? today, AppDbContext db, CancellationToken ct)
    {
        var now = DateTimeOffset.UtcNow;
        var period = days is > 0 and <= 365 ? days : null;

        var rowsQuery = db.WhatsAppClicks.AsNoTracking().Where(c => c.Business.IsPublished);
        if (today == true)
        {
            var since = StartOfDay(now);
            rowsQuery = rowsQuery.Where(c => c.ClickedAt >= since);
        }
        else if (period is int d)
        {
            var since = now.AddDays(-d);
            rowsQuery = rowsQuery.Where(c => c.ClickedAt >= since);
        }

        var rows = await rowsQuery
            .Select(c => new StatRow(c.BusinessId, c.Business.NameEn, c.Product != null ? c.Product.NameEn : null,
                c.Channel, c.Source, c.ClickedAt))
            .ToListAsync(ct);

        var businesses = await db.Businesses.AsNoTracking().CountAsync(b => b.IsPublished, ct);
        var products = await db.Products.AsNoTracking().CountAsync(p => p.Business.IsPublished, ct);

        var festival = await db.Events.AsNoTracking()
            .Where(e => e.IsPublished && e.Slug == FestivalSlug)
            .Select(e => new
            {
                e.NameEn,
                Listed = e.Businesses.Where(b => b.IsPublished).Select(b => new { b.Id, b.NameEn }).ToList(),
            })
            .FirstOrDefaultAsync(ct);

        var listed = festival?.Listed.Select(b => (b.Id, b.NameEn)).ToList() ?? [];
        return Results.Ok(Summarise(rows, now, period, businesses, products, festival?.NameEn, listed));
    }

    /// <summary>Midnight at the start of the current day in the UAE (UTC+4, no daylight saving), as a UTC value for the database.</summary>
    public static DateTimeOffset StartOfDay(DateTimeOffset now)
    {
        var uae = now.ToOffset(TimeSpan.FromHours(4));
        return new DateTimeOffset(uae.Year, uae.Month, uae.Day, 0, 0, 0, uae.Offset).ToUniversalTime();
    }

    /// <summary>Which stage of the visit a contact tap belongs to, from the recorded source.</summary>
    public static string Arrival(string? source)
    {
        var s = (source ?? string.Empty).Trim().ToLowerInvariant();
        if (s == "qr-" + FestivalSlug) return "Festival QR code";
        if (s == FestivalSlug) return "Festival page";
        if (s == "qr") return "Business QR code";
        return "Website (direct)";
    }

    public static PilotStats Summarise(
        IReadOnlyList<StatRow> rows,
        DateTimeOffset generatedAt,
        int? days,
        int publishedBusinesses,
        int publishedProducts,
        string? festivalName,
        IReadOnlyList<(int Id, string Name)> festivalBusinesses)
    {
        static IReadOnlyList<NameCount> Rank(IEnumerable<string> keys, int take = int.MaxValue) => keys
            .GroupBy(k => k)
            .Select(g => new NameCount(g.Key, g.Count()))
            .OrderByDescending(x => x.Count)
            .ThenBy(x => x.Name, StringComparer.Ordinal)
            .Take(take)
            .ToList();

        var listedIds = festivalBusinesses.Select(b => b.Id).ToHashSet();

        FestivalStats? festival = festivalName is null
            ? null
            : new FestivalStats(
                festivalName,
                festivalBusinesses.Select(b => b.Name).OrderBy(n => n, StringComparer.Ordinal).ToList(),
                rows.Count(r => Arrival(r.Source) == "Festival page"),
                rows.Count(r => Arrival(r.Source) == "Festival QR code"),
                rows.Count(r => listedIds.Contains(r.BusinessId)),
                festivalBusinesses
                    .Select(b => new NameCount(b.Name, rows.Count(r => r.BusinessId == b.Id && Arrival(r.Source) == "Festival QR code")))
                    .OrderByDescending(x => x.Count)
                    .ThenBy(x => x.Name, StringComparer.Ordinal)
                    .ToList());

        return new PilotStats(
            generatedAt,
            days,
            publishedBusinesses,
            publishedProducts,
            rows.Count,
            rows.Count(r => r.Channel == "whatsapp"),
            rows.Count(r => r.Channel == "instagram"),
            Rank(rows.Select(r => r.Business)),
            Rank(rows.Where(r => r.Product is not null).Select(r => $"{r.Business} - {r.Product}"), 5),
            Rank(rows.Select(r => Arrival(r.Source))),
            rows.GroupBy(r => r.ClickedAt.UtcDateTime.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture))
                .OrderBy(g => g.Key, StringComparer.Ordinal)
                .Select(g => new DayCount(g.Key, g.Count()))
                .ToList(),
            festival);
    }
}
