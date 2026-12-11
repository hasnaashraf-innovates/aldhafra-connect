namespace AlDhafraConnect.Api.Data.Entities;

/// <summary>
/// One click on a contact button (WhatsApp or Instagram). A click is a potential customer contact:
/// it does not prove that a message was sent or a sale took place.
/// </summary>
public class WhatsAppClick
{
    public long Id { get; set; }

    public int BusinessId { get; set; }
    public Business Business { get; set; } = null!;

    /// <summary>The product the visitor was viewing, if any.</summary>
    public int? ProductId { get; set; }
    public Product? Product { get; set; }

    public DateTimeOffset ClickedAt { get; set; } = DateTimeOffset.UtcNow;

    /// <summary>Which contact option was used: "whatsapp" or "instagram".</summary>
    public string Channel { get; set; } = "whatsapp";

    /// <summary>Where the visitor came from (for example "profile", "product", "search"). No personal data.</summary>
    public string? Source { get; set; }
}
