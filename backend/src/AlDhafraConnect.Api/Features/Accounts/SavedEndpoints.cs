using System.Text.RegularExpressions;
using AlDhafraConnect.Api.Data;
using AlDhafraConnect.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace AlDhafraConnect.Api.Features.Accounts;

public sealed record SavedProductRef(string Slug, int Id);

/// <summary>The saved list as the website keeps it: business slugs, and products as (business slug, product id).</summary>
public sealed record SavedState(IReadOnlyList<string> Businesses, IReadOnlyList<SavedProductRef> Products);

public sealed record SavedRequest(List<string>? Businesses, List<SavedProductRef>? Products);

public static partial class SavedEndpoints
{
    public const int MaxBusinesses = 100;
    public const int MaxProducts = 200;

    [GeneratedRegex("^[a-z0-9-]{1,100}$")]
    private static partial Regex SlugPattern();

    public static IEndpointRouteBuilder MapSavedEndpoints(this IEndpointRouteBuilder app)
    {
        // The signed-in visitor's saved list. Guests never call these: their list stays on their phone.
        app.MapGet("/api/me/saved", Get)
            .RequireAuthorization(AuthSetup.VerifiedPolicy)
            .WithName("GetSaved").WithTags("Accounts");
        app.MapPut("/api/me/saved", Replace)
            .RequireAuthorization(AuthSetup.VerifiedPolicy)
            .WithName("ReplaceSaved").WithTags("Accounts");
        app.MapDelete("/api/me/saved", Clear)
            .RequireAuthorization(AuthSetup.VerifiedPolicy)
            .WithName("ClearSaved").WithTags("Accounts");
        return app;
    }

    private static async Task<IResult> Get(HttpContext http, AppDbContext db, CancellationToken ct) =>
        Results.Ok(await Load(db, AuthSetup.VerifiedEmail(http.User)!, ct));

    private static async Task<IResult> Clear(HttpContext http, AppDbContext db, CancellationToken ct)
    {
        var email = AuthSetup.VerifiedEmail(http.User)!;
        db.SavedItems.RemoveRange(await db.SavedItems.Where(s => s.Email == email).ToListAsync(ct));
        await db.SaveChangesAsync(ct);
        return Results.NoContent();
    }

    /// <summary>Replaces the whole saved list. Unknown, unpublished or mismatched items are dropped, never trusted.</summary>
    private static async Task<IResult> Replace(SavedRequest request, HttpContext http, AppDbContext db, CancellationToken ct)
    {
        var businesses = (request.Businesses ?? []).Where(s => s is not null && SlugPattern().IsMatch(s)).Distinct().ToList();
        var products = (request.Products ?? [])
            .Where(p => p is not null && SlugPattern().IsMatch(p.Slug ?? "") && p.Id > 0)
            .DistinctBy(p => (p.Slug, p.Id))
            .ToList();

        if (businesses.Count > MaxBusinesses || products.Count > MaxProducts)
        {
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["saved"] = ["Too many saved items."] });
        }

        var email = AuthSetup.VerifiedEmail(http.User)!;

        var knownBusinesses = await db.Businesses.AsNoTracking()
            .Where(b => b.IsPublished && businesses.Contains(b.Slug))
            .Select(b => new { b.Id, b.Slug })
            .ToListAsync(ct);

        var productIds = products.Select(p => p.Id).ToList();
        var knownProducts = await db.Products.AsNoTracking()
            .Where(p => p.Business.IsPublished && productIds.Contains(p.Id))
            .Select(p => new { p.Id, p.BusinessId, BusinessSlug = p.Business.Slug })
            .ToListAsync(ct);

        db.SavedItems.RemoveRange(await db.SavedItems.Where(s => s.Email == email).ToListAsync(ct));

        foreach (var b in knownBusinesses)
        {
            db.SavedItems.Add(new SavedItem { Email = email, BusinessId = b.Id });
        }

        foreach (var p in products)
        {
            var match = knownProducts.FirstOrDefault(k => k.Id == p.Id && k.BusinessSlug == p.Slug);
            if (match is not null)
            {
                db.SavedItems.Add(new SavedItem { Email = email, BusinessId = match.BusinessId, ProductId = match.Id });
            }
        }

        await db.SaveChangesAsync(ct);
        return Results.Ok(await Load(db, email, ct));
    }

    private static async Task<SavedState> Load(AppDbContext db, string email, CancellationToken ct)
    {
        var rows = await db.SavedItems.AsNoTracking()
            .Where(s => s.Email == email && s.Business.IsPublished)
            .OrderBy(s => s.Id)
            .Select(s => new { s.ProductId, s.Business.Slug })
            .ToListAsync(ct);

        return new SavedState(
            rows.Where(r => r.ProductId is null).Select(r => r.Slug).ToList(),
            rows.Where(r => r.ProductId is not null).Select(r => new SavedProductRef(r.Slug, r.ProductId!.Value)).ToList());
    }
}
