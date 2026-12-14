using AlDhafraConnect.Api.Data;
using AlDhafraConnect.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace AlDhafraConnect.Api.Features.ContactClicks;

public static class ContactClickEndpoints
{
    private const int MaxSourceLength = 50;
    private const string DefaultSource = "web";
    private const string PrefilledMessage = "Hello, I found your business on Al Dhafra Connect.";

    public static IEndpointRouteBuilder MapContactClickEndpoints(this IEndpointRouteBuilder app)
    {
        // Records a contact click, then sends the visitor to the business on WhatsApp (when it has
        // a WhatsApp number) or on Instagram. A click is a potential customer contact: it does not
        // prove that a message was sent or a sale made. No personal data (IP address, user agent)
        // is stored.
        app.MapGet("/api/go/contact/{businessId:int}", GoToContact)
            .WithName("GoToContact")
            .WithTags("Contact clicks");

        return app;
    }

    private static async Task<IResult> GoToContact(
        int businessId,
        int? productId,
        string? source,
        AppDbContext db,
        ILogger<WhatsAppClick> logger,
        CancellationToken ct)
    {
        // Unknown and unpublished businesses give the same answer.
        var business = await db.Businesses.AsNoTracking()
            .Where(b => b.Id == businessId && b.IsPublished)
            .Select(b => new { b.Id, b.WhatsAppNumber, b.Instagram })
            .FirstOrDefaultAsync(ct);

        if (business is null)
        {
            return Results.NotFound();
        }

        // Only keep the product when it really belongs to this business. Its name goes into the
        // message, together with a link to its photo, so the owner can see what the visitor is asking about.
        var product = productId is int pid
            ? await db.Products.AsNoTracking()
                .Where(p => p.Id == pid && p.BusinessId == business.Id)
                .Select(p => new
                {
                    p.Id,
                    p.NameEn,
                    Image = p.Images.OrderBy(i => i.SortOrder).ThenBy(i => i.Id).Select(i => i.Url).FirstOrDefault()
                })
                .FirstOrDefaultAsync(ct)
            : null;

        var target = ContactResolver.Resolve(business.WhatsAppNumber, business.Instagram, BuildMessage(product?.NameEn, product?.Image));
        if (target is null)
        {
            logger.LogWarning("Business {BusinessId} has no usable contact option", business.Id);
            return Results.NotFound();
        }

        try
        {
            db.WhatsAppClicks.Add(new WhatsAppClick
            {
                BusinessId = business.Id,
                ProductId = product?.Id,
                ClickedAt = DateTimeOffset.UtcNow,
                Channel = target.Channel,
                Source = CleanSource(source)
            });
            await db.SaveChangesAsync(ct);
        }
        catch (Exception ex)
        {
            // Tracking is best effort: the visitor still reaches the business.
            logger.LogError(ex, "Could not record a contact click for business {BusinessId}", business.Id);
        }

        return Results.Redirect(target.Url);
    }

    /// <summary>
    /// The enquiry message: a greeting, plus the product name and a link to its photo when the visitor
    /// asked about one. WhatsApp shows a link to a photo as a picture preview.
    /// </summary>
    internal static string BuildMessage(string? productName, string? imageUrl = null)
    {
        var name = productName?.Trim();
        if (string.IsNullOrEmpty(name))
        {
            return PrefilledMessage;
        }

        var message = $"{PrefilledMessage} I am asking about: {name}";
        var photo = PreviewImage(imageUrl);
        return photo is null ? message : $"{message}{Environment.NewLine}{photo}";
    }

    /// <summary>A plain JPEG version of a product photo, which chat apps can preview. Only web links are used.</summary>
    internal static string? PreviewImage(string? imageUrl)
    {
        if (string.IsNullOrWhiteSpace(imageUrl)
            || !Uri.TryCreate(imageUrl.Trim(), UriKind.Absolute, out var uri)
            || uri.Scheme != Uri.UriSchemeHttps)
        {
            return null;
        }

        return uri.AbsoluteUri.Replace("f_auto,q_auto,w_1200", "f_jpg,q_auto,w_800", StringComparison.Ordinal);
    }

    internal static string CleanSource(string? source)
    {
        if (string.IsNullOrWhiteSpace(source))
        {
            return DefaultSource;
        }

        var cleaned = new string(source.Trim()
            .Where(c => char.IsAsciiLetterOrDigit(c) || c is '-' or '_')
            .ToArray());

        if (cleaned.Length == 0)
        {
            return DefaultSource;
        }

        return cleaned.Length > MaxSourceLength ? cleaned[..MaxSourceLength] : cleaned;
    }
}
