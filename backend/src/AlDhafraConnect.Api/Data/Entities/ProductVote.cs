namespace AlDhafraConnect.Api.Data.Entities;

/// <summary>A signed-in visitor's like (+1) or dislike (-1) of one product. One vote per person per product.</summary>
public class ProductVote
{
    public long Id { get; set; }

    /// <summary>The voter's verified email, lower-case. Never returned by the API.</summary>
    public string Email { get; set; } = "";

    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;

    /// <summary>+1 for a like, -1 for a dislike.</summary>
    public int Value { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
