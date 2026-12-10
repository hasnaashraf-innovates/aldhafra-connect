namespace AlDhafraConnect.Api.Data.Entities;

/// <summary>
/// A town or area of Al Dhafra (a fixed, seeded list). Businesses show the area,
/// not an exact home address.
/// </summary>
public class Area
{
    public int Id { get; set; }

    /// <summary>English name (required).</summary>
    public string NameEn { get; set; } = "";

    /// <summary>Arabic name (optional; the API falls back to English when empty).</summary>
    public string? NameAr { get; set; }

    public List<Business> Businesses { get; set; } = [];
}
