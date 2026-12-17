namespace AlDhafraConnect.Api.Data.Entities;

/// <summary>
/// One business or product that a signed-in visitor saved. Tied to the visitor's verified email address so the
/// saved list follows them to another phone. Guests who do not sign in keep their list on their own phone only.
/// </summary>
public class SavedItem
{
    public long Id { get; set; }

    /// <summary>The visitor's verified email address, stored in lower case.</summary>
    public string Email { get; set; } = "";

    public int BusinessId { get; set; }
    public Business Business { get; set; } = null!;

    /// <summary>Set when a product was saved; null when the whole business was saved.</summary>
    public int? ProductId { get; set; }
    public Product? Product { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
