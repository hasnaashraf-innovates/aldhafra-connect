namespace AlDhafraConnect.Api.Data.Entities;

/// <summary>
/// A small local business. English fields are required; Arabic fields are optional.
/// A business can only be published once the owner's consent is recorded.
/// </summary>
public class Business
{
    public int Id { get; set; }

    /// <summary>Short, unique, URL-friendly name (for example "ruwais-sweet-bakes").</summary>
    public string Slug { get; set; } = "";

    public string NameEn { get; set; } = "";
    public string? NameAr { get; set; }

    public int CategoryId { get; set; }
    public Category Category { get; set; } = null!;

    /// <summary>Town or area shown publicly (not an exact home address).</summary>
    public int AreaId { get; set; }
    public Area Area { get; set; } = null!;

    public string DescriptionEn { get; set; } = "";
    public string? DescriptionAr { get; set; }

    /// <summary>Where the business can deliver or serve, so no unsupported delivery is promised.</summary>
    public string? ServiceAreaEn { get; set; }
    public string? ServiceAreaAr { get; set; }

    /// <summary>Optional WhatsApp number in international format, digits only (for example 9715XXXXXXXX). Not returned by the API.</summary>
    public string? WhatsAppNumber { get; set; }

    /// <summary>Instagram handle without the @ (for example "bouquet.scentique.candles"). Used as the contact channel when there is no WhatsApp number.</summary>
    public string? Instagram { get; set; }

    /// <summary>
    /// Optional current offer, written by the admin from what the owner says (for example a festival special).
    /// Shown on the business page. No messages are sent.
    /// </summary>
    public string? OfferEn { get; set; }
    public string? OfferAr { get; set; }

    public bool IsPublished { get; set; }

    // Consent (required before publishing)
    public DateOnly? ConsentDate { get; set; }
    public ConsentMethod? ConsentMethod { get; set; }

    /// <summary>Optional short note, for example "WhatsApp message confirming details and photos may be published".</summary>
    public string? ConsentNote { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

    public List<Product> Products { get; set; } = [];
    public List<Image> Images { get; set; } = [];
    public List<WhatsAppClick> WhatsAppClicks { get; set; } = [];
    public List<Event> Events { get; set; } = [];
}
