namespace AlDhafraConnect.Api.Data.Entities;

/// <summary>A business category (for example home baking, candles). Names in English and Arabic.</summary>
public class Category
{
    public int Id { get; set; }

    /// <summary>English name (required).</summary>
    public string NameEn { get; set; } = "";

    /// <summary>Arabic name (optional; the API falls back to English when empty).</summary>
    public string? NameAr { get; set; }

    public List<Business> Businesses { get; set; } = [];
}
