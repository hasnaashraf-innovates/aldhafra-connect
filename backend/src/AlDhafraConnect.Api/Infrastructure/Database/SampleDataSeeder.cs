using AlDhafraConnect.Api.Data;
using AlDhafraConnect.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace AlDhafraConnect.Api.Infrastructure.Database;

/// <summary>
/// Adds clearly fake "Sample" businesses to a DEVELOPMENT database so the API and the
/// frontend can be tested. These are not real businesses and are never used in production.
/// Run with: dotnet run -- --seed-sample-data   (Development environment only).
/// </summary>
public static class SampleDataSeeder
{
    public const string Argument = "--seed-sample-data";
    private const string SlugPrefix = "sample-";
    private const string Note = "SAMPLE TEST DATA - not a real business and no real consent.";

    public static async Task<int> SeedAsync(AppDbContext db, CancellationToken ct = default)
    {
        // Replace earlier sample rows so the command can be run again.
        var old = await db.Businesses.Where(b => b.Slug.StartsWith(SlugPrefix)).ToListAsync(ct);
        db.Businesses.RemoveRange(old);
        await db.SaveChangesAsync(ct);

        var categories = await db.Categories.ToDictionaryAsync(c => c.NameEn, c => c.Id, ct);
        var areas = await db.Areas.ToDictionaryAsync(a => a.NameEn, a => a.Id, ct);

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var photo = (string text) => $"https://placehold.co/800x600?text={Uri.EscapeDataString(text)}";

        Business Make(string slug, string nameEn, string? nameAr, string category, string area,
            string descriptionEn, string? descriptionAr, string? number, bool published,
            string? instagram = null) => new()
        {
            Slug = SlugPrefix + slug,
            NameEn = nameEn,
            NameAr = nameAr,
            CategoryId = categories[category],
            AreaId = areas[area],
            DescriptionEn = descriptionEn,
            DescriptionAr = descriptionAr,
            ServiceAreaEn = "Sample service area (test data)",
            WhatsAppNumber = number,
            Instagram = instagram,
            IsPublished = published,
            ConsentDate = published ? today : null,
            ConsentMethod = published ? ConsentMethod.Written : null,
            ConsentNote = Note
        };

        var bakery = Make("bakery", "Sample Bakery (test data)", "مخبز تجريبي (بيانات اختبار)",
            "Home baking & gifts", "Al Dhannah",
            "A made-up home bakery used only to test the site. Cakes, cookies and gift boxes.",
            "مخبز منزلي وهمي لاختبار الموقع فقط.", "971500000001", true);
        bakery.Products =
        [
            new() { NameEn = "Sample celebration cake", NameAr = "كعكة احتفال تجريبية",
                DescriptionEn = "A made-up custom cake.", PriceFrom = 120m, IsCustomisable = true,
                Images = [new() { Url = photo("Sample cake"), CloudinaryPublicId = "sample", SortOrder = 0 }] },
            new() { NameEn = "Sample cookie box", DescriptionEn = "A made-up box of cookies.", PriceFrom = 45m }
        ];
        bakery.Images = [new() { Url = photo("Sample bakery"), CloudinaryPublicId = "sample", SortOrder = 0 }];

        var candles = Make("candles", "Sample Candles (test data)", null,
            "Candles & home fragrance", "Madinat Zayed",
            "A made-up candle maker used only to test the site.", null, "971500000002", true);
        candles.Products =
        [
            new() { NameEn = "Sample scented candle", DescriptionEn = "A made-up candle.", PriceFrom = 35m }
        ];
        candles.Images = [new() { Url = photo("Sample candles"), CloudinaryPublicId = "sample", SortOrder = 0 }];

        var cosmetics = Make("cosmetics", "Sample Herbal Care (test data)", null,
            "Cosmetics & herbal care", "Liwa",
            "A made-up herbal care seller used only to test the site. Contact is through Instagram only.",
            null, null, true, instagram: "sample.herbalcare");

        // Never published: proves unpublished businesses stay hidden from visitors.
        var hidden = Make("unpublished", "Sample Hidden Business (not published)", null,
            "Other", "Mirfa", "Must never appear in public results.", null, "971500000004", false);

        // Test offers and event links, so the event page and offer line can be tried in development.
        bakery.OfferEn = "Sample festival offer (test data): 10% off gift boxes.";
        bakery.OfferAr = "عرض تجريبي (بيانات اختبار): خصم ١٠٪ على صناديق الهدايا.";

        var liwa = await db.Events.FirstOrDefaultAsync(e => e.Slug == "liwa-festival", ct);
        if (liwa is not null)
        {
            bakery.Events = [liwa];
            candles.Events = [liwa];
            cosmetics.Events = [liwa];
            hidden.Events = [liwa];
        }

        db.Businesses.AddRange(bakery, candles, cosmetics, hidden);
        await db.SaveChangesAsync(ct);
        return 4;
    }
}
