namespace AlDhafraConnect.Api.Data.Entities;

/// <summary>A signed-in visitor's review of one product. One review per person per product.</summary>
public class ProductReview
{
    public int Id { get; set; }

    /// <summary>The reviewer's verified email, lower-case. Never returned by the API.</summary>
    public string Email { get; set; } = "";

    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;

    /// <summary>1 to 5.</summary>
    public int Stars { get; set; }

    public string? Comment { get; set; }

    /// <summary>The name the reviewer chose to show next to the review.</summary>
    public string DisplayName { get; set; } = "";

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
