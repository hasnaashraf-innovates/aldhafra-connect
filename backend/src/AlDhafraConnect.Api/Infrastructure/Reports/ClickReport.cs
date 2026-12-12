using System.Globalization;
using System.Text;
using AlDhafraConnect.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace AlDhafraConnect.Api.Infrastructure.Reports;

/// <summary>One recorded contact click, reduced to what the report needs. No personal data.</summary>
public sealed record ClickRow(string Business, string? Product, string Channel, string? Source, DateTimeOffset ClickedAt);

/// <summary>
/// Prints contact clicks per business, product, channel, source and day, for the testing evidence.
/// A click is a potential customer contact: it does not prove that a message was sent or a sale made.
/// Run with: dotnet run -- --click-report [--days 7]   (reads whichever database is configured).
/// </summary>
public static class ClickReport
{
    public const string Argument = "--click-report";
    public const string DaysArgument = "--days";

    public static async Task<string> BuildAsync(AppDbContext db, int? days, CancellationToken ct = default)
    {
        var now = DateTimeOffset.UtcNow;
        var clicks = db.WhatsAppClicks.AsNoTracking().AsQueryable();
        if (days is int d)
        {
            var since = now.AddDays(-d);
            clicks = clicks.Where(c => c.ClickedAt >= since);
        }

        // The pilot is small, so the rows are grouped in memory.
        var rows = await clicks
            .Select(c => new ClickRow(
                c.Business.NameEn,
                c.Product != null ? c.Product.NameEn : null,
                c.Channel,
                c.Source,
                c.ClickedAt))
            .ToListAsync(ct);

        return Format(rows, now, days);
    }

    public static string Format(IReadOnlyList<ClickRow> rows, DateTimeOffset generatedAt, int? days)
    {
        var text = new StringBuilder();
        text.AppendLine($"Contact clicks report - generated {generatedAt.UtcDateTime:yyyy-MM-dd HH:mm} UTC");
        text.AppendLine(days is int d ? $"Period: last {d} day(s)" : "Period: all time");
        text.AppendLine("A click is a potential customer contact. It does not prove that a message was sent or a sale made.");
        text.AppendLine();
        text.AppendLine($"Total clicks: {rows.Count}");

        if (rows.Count == 0)
        {
            return text.ToString();
        }

        Section(text, "By channel", rows.GroupBy(r => r.Channel));
        Section(text, "By source (qr = scanned a QR code, web = opened the site directly)",
            rows.GroupBy(r => string.IsNullOrWhiteSpace(r.Source) ? "web" : r.Source!));
        Section(text, "By business", rows.GroupBy(r => r.Business));

        var withProduct = rows.Where(r => r.Product is not null).ToList();
        if (withProduct.Count > 0)
        {
            Section(text, "By product (clicks made from a product card)",
                withProduct.GroupBy(r => $"{r.Business} - {r.Product}"));
        }

        Section(text, "By day (UTC)",
            rows.GroupBy(r => r.ClickedAt.UtcDateTime.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)),
            orderByKey: true);

        return text.ToString();
    }

    private static void Section(StringBuilder text, string title, IEnumerable<IGrouping<string, ClickRow>> groups,
        bool orderByKey = false)
    {
        text.AppendLine();
        text.AppendLine(title);

        var ordered = orderByKey
            ? groups.OrderBy(g => g.Key, StringComparer.Ordinal)
            : groups.OrderByDescending(g => g.Count()).ThenBy(g => g.Key, StringComparer.Ordinal);

        foreach (var group in ordered)
        {
            text.AppendLine($"  {group.Count(),4}  {group.Key}");
        }
    }
}
