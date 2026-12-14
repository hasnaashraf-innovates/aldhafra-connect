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
        // WhatsApp message, so the owner can see what the visitor is asking about.
        var product = productId is int pid
            ? await db.Products.AsNoTracking()
                .Where(p => p.Id == pid && p.BusinessId == business.Id)
                .Select(p => new { p.Id, p.NameEn })
                .FirstOrDefaultAsync(ct)
            : null;

        var target = ContactResolver.Resolve(business.WhatsAppNumber, business.Instagram, BuildMessage(product?.NameEn));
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

    /// <summary>The WhatsApp message: a greeting, plus the product when the visitor asked about one.</summary>
    internal static string BuildMessage(string? productName)
    {
        var name = productName?.Trim();
        return string.IsNullOrEmpty(name)
            ? PrefilledMessage
            : $"{PrefilledMessage} I am asking about: {name}";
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
