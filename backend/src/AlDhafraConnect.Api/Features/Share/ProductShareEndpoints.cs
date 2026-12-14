using System.Net;
using AlDhafraConnect.Api.Data;
using AlDhafraConnect.Api.Features.ContactClicks;
using Microsoft.EntityFrameworkCore;

namespace AlDhafraConnect.Api.Features.Share;

public static class ProductShareEndpoints
{
    private const int MaxDescriptionLength = 140;

    public static IEndpointRouteBuilder MapProductShareEndpoints(this IEndpointRouteBuilder app)
    {
        // A small page that chat apps read to show a picture preview (photo, product name) when a
        // product link is pasted into a message. People who open it are sent on to the business page.
        app.MapGet("/api/share/product/{id:int}", GetShare)
            .WithName("GetProductShare")
            .WithTags("Share");

        return app;
    }

    /// <summary>The public link to a product's share page, built from the address the request came in on.</summary>
    public static string Url(HttpRequest request, int productId)
    {
        var local = request.Host.Host is "localhost" or "127.0.0.1";
        var scheme = local ? request.Scheme : "https";
        return $"{scheme}://{request.Host}/api/share/product/{productId}";
    }

    private static async Task<IResult> GetShare(int id, AppDbContext db, IConfiguration config, CancellationToken ct)
    {
        var product = await db.Products.AsNoTracking()
            .Where(p => p.Id == id && p.Business.IsPublished)
            .Select(p => new
            {
                p.NameEn,
                p.DescriptionEn,
                Business = p.Business.NameEn,
                p.Business.Slug,
                Image = p.Images.OrderBy(i => i.SortOrder).ThenBy(i => i.Id).Select(i => i.Url).FirstOrDefault()
            })
            .FirstOrDefaultAsync(ct);

        if (product is null)
        {
            return Results.NotFound();
        }

        var site = (config.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? []).FirstOrDefault()?.TrimEnd('/');
        var businessPage = site is null ? null : $"{site}/businesses/{Uri.EscapeDataString(product.Slug)}";

        return Results.Content(
            BuildPage(product.NameEn, product.DescriptionEn, product.Business, ContactClickEndpoints.PreviewImage(product.Image), businessPage),
            "text/html; charset=utf-8");
    }

    internal static string BuildPage(string name, string description, string business, string? imageUrl, string? businessPage)
    {
        static string E(string? value) => WebUtility.HtmlEncode(value ?? string.Empty);

        var text = description.Trim();
        if (text.Length > MaxDescriptionLength)
        {
            text = text[..MaxDescriptionLength].TrimEnd() + "...";
        }

        var title = $"{name} - {business}";
        var image = imageUrl is null
            ? string.Empty
            : $"<meta property=\"og:image\" content=\"{E(imageUrl)}\"><meta name=\"twitter:card\" content=\"summary_large_image\">";
        var go = businessPage is null
            ? string.Empty
            : $"<meta http-equiv=\"refresh\" content=\"0;url={E(businessPage)}\"><p><a href=\"{E(businessPage)}\">{E(business)}</a></p>";

        return "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"utf-8\">"
               + $"<title>{E(title)}</title>"
               + "<meta property=\"og:type\" content=\"website\"><meta property=\"og:site_name\" content=\"Al Dhafra Connect\">"
               + $"<meta property=\"og:title\" content=\"{E(title)}\"><meta property=\"og:description\" content=\"{E(text)}\">"
               + image
               + "</head><body>" + $"<h1>{E(name)}</h1><p>{E(business)}</p>" + go + "</body></html>";
    }
}
