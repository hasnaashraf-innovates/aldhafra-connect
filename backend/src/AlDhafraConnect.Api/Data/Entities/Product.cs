namespace AlDhafraConnect.Api.Data.Entities;

/// <summary>A product or service offered by a business.</summary>
public class Product
{
    public int Id { get; set; }

    public int BusinessId { get; set; }
    public Business Business { get; set; } = null!;

    public string NameEn { get; set; } = "";
    public string? NameAr { get; set; }

    public string DescriptionEn { get; set; } = "";
    public string? DescriptionAr { get; set; }

    /// <summary>Optional "price from" amount in AED (shown only where the business wants to show prices).</summary>
    public decimal? PriceFrom { get; set; }

    /// <summary>Whether the product can be customised (for example custom cake designs).</summary>
    public bool IsCustomisable { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public List<Image> Images { get; set; } = [];
    public List<WhatsAppClick> WhatsAppClicks { get; set; } = [];
}
