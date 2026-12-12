namespace AlDhafraConnect.Api.Data.Entities;

/// <summary>
/// A festival or other event that local businesses can be shown against (for example Liwa Festival).
/// Showing a business on an event page is a proposal for the pilot: it does not mean the business
/// has confirmed a stall there. The note explains that to visitors.
/// </summary>
public class Event
{
    public int Id { get; set; }

    /// <summary>Short, unique, URL-friendly name (for example "liwa-festival").</summary>
    public string Slug { get; set; } = "";

    public string NameEn { get; set; } = "";
    public string? NameAr { get; set; }

    public string DescriptionEn { get; set; } = "";
    public string? DescriptionAr { get; set; }

    /// <summary>Plain statement of what the listing means, shown on the event page.</summary>
    public string? NoteEn { get; set; }
    public string? NoteAr { get; set; }

    public bool IsPublished { get; set; } = true;

    public List<Business> Businesses { get; set; } = [];
}
