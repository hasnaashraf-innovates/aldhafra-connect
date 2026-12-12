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

    /// <summary>
    /// Liwa Festival is the context from the hackathon brief. The note states plainly that the businesses
    /// shown are a pilot proposal and not confirmed festival vendors. Arabic text needs native review.
    /// </summary>
    public static readonly Event[] Events =
    [
        new()
        {
            Id = 1,
            Slug = "liwa-festival",
            NameEn = "Liwa Festival",
            NameAr = "مهرجان ليوا",
            DescriptionEn = "Liwa Festival is Al Dhafra's premier event and brings many visitors to the region. " +
                            "Al Dhafra Connect helps visitors discover small local businesses and contact them directly, " +
                            "during the visit and afterwards.",
            DescriptionAr = "مهرجان ليوا هو الحدث الأبرز في الظفرة ويستقطب الزوار إلى المنطقة. " +
                            "يساعد «الظفرة كونكت» الزوار على اكتشاف الأعمال المحلية الصغيرة والتواصل معها مباشرة، " +
                            "أثناء الزيارة وبعدها.",
            NoteEn = "Pilot proposal: the businesses shown here are from Al Dhannah and Ruwais and could set up a stall " +
                     "at the festival. They are not confirmed festival vendors. Businesses from Liwa and other parts " +
                     "of Al Dhafra can be added in the same way.",
            NoteAr = "اقتراح تجريبي: الأعمال المعروضة هنا من الظنة والرويس، ويمكنها إقامة منصة بيع في المهرجان. " +
                     "وهي ليست بائعين مؤكدين في المهرجان. ويمكن إضافة أعمال من ليوا وسائر مناطق الظفرة بالطريقة نفسها.",
            IsPublished = true,
        },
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
