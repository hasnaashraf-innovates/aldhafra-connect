using AlDhafraConnect.Api.Data.Entities;

namespace AlDhafraConnect.Api.Data;

/// <summary>
/// Fixed lookup values loaded by the migration: categories and towns/areas, in English and Arabic.
/// The Arabic names should be reviewed by a native speaker before the demo.
/// </summary>
internal static class SeedData
{
    public static readonly Category[] Categories =
    [
        new() { Id = 1, NameEn = "Home baking & gifts",     NameAr = "المخبوزات والهدايا المنزلية" },
        new() { Id = 2, NameEn = "Candles & home fragrance", NameAr = "الشموع والعطور المنزلية" },
        new() { Id = 3, NameEn = "Cosmetics & herbal care",  NameAr = "مستحضرات التجميل والعناية بالأعشاب" },
        new() { Id = 4, NameEn = "Tuition & tutoring",       NameAr = "الدروس الخصوصية" },
        new() { Id = 5, NameEn = "Art & creative work",      NameAr = "الفنون والأعمال الإبداعية" },
        new() { Id = 6, NameEn = "Other",                    NameAr = "أخرى" },
    ];

    public static readonly Area[] Areas =
    [
        new() { Id = 1, NameEn = "Ruwais",        NameAr = "الرويس" },
        new() { Id = 2, NameEn = "Al Dhannah",    NameAr = "الظنة" },
        new() { Id = 3, NameEn = "Ghayathi",      NameAr = "غياثي" },
        new() { Id = 4, NameEn = "Mirfa",         NameAr = "المرفأ" },
        new() { Id = 5, NameEn = "Madinat Zayed", NameAr = "مدينة زايد" },
        new() { Id = 6, NameEn = "Liwa",          NameAr = "ليوا" },
    ];
}
