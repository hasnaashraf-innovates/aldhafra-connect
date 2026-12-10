namespace AlDhafraConnect.Api.Data.Entities;

/// <summary>
/// A photo stored in Cloudinary. Only the link is kept here. Each image belongs to
/// exactly one business or one product.
/// </summary>
public class Image
{
    public int Id { get; set; }

    public int? BusinessId { get; set; }
    public Business? Business { get; set; }

    public int? ProductId { get; set; }
    public Product? Product { get; set; }

    /// <summary>Delivery URL of the image.</summary>
    public string Url { get; set; } = "";

    /// <summary>Cloudinary public ID (needed to replace or delete the image).</summary>
    public string CloudinaryPublicId { get; set; } = "";

    public int SortOrder { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
