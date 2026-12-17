namespace AlDhafraConnect.Api.Data.Entities;

/// <summary>
/// Links a signed-in person (by their verified email address) to the one business they own.
/// Created by the admin. A person with no link here has no owner access.
/// </summary>
public class BusinessOwner
{
    public int Id { get; set; }

    /// <summary>The owner's email address, stored in lower case.</summary>
    public string Email { get; set; } = "";

    public int BusinessId { get; set; }
    public Business Business { get; set; } = null!;

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
