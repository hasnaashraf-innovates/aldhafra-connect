using AlDhafraConnect.Api.Data;
using AlDhafraConnect.Api.Data.Entities;
using AlDhafraConnect.Api.Features.Feedback;
using AlDhafraConnect.Api.Features.Stats;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AlDhafraConnect.Api.Features.Accounts;

public sealed record MeBusiness(int Id, string Slug, string NameEn, string? NameAr);

public sealed record MeResponse(string Email, bool IsAdmin, MeBusiness? Business);

public sealed record OwnerLink(int Id, string Email, int BusinessId, string BusinessName);

public sealed record AdminBusiness(int Id, string Slug, string NameEn, bool IsPublished);

public sealed record CreateOwnerRequest(string? Email, int BusinessId);

public static class AccountEndpoints
{
    public static IEndpointRouteBuilder MapAccountEndpoints(this IEndpointRouteBuilder app)
    {
        // Who am I: the signed-in person's email, whether they are an admin and which business (if any) they own.
        app.MapGet("/api/me", GetMe)
            .RequireAuthorization(AuthSetup.VerifiedPolicy)
            .WithName("GetMe").WithTags("Accounts");

        // The owner's own contact counts. An owner can only ever see their own business.
        app.MapGet("/api/owner/stats", GetOwnerStats)
            .RequireAuthorization(AuthSetup.VerifiedPolicy)
            .WithName("GetOwnerStats").WithTags("Accounts");

        app.MapSavedEndpoints();
        app.MapFeedbackAccountEndpoints();

        var admin = app.MapGroup("/api/admin")
            .RequireAuthorization(AuthSetup.AdminPolicy)
            .WithTags("Admin");
        admin.MapGet("/businesses", ListBusinesses).WithName("AdminListBusinesses");
        admin.MapGet("/owners", ListOwners).WithName("AdminListOwners");
        admin.MapPost("/owners", CreateOwner).WithName("AdminCreateOwner");
        admin.MapDelete("/owners/{id:int}", DeleteOwner).WithName("AdminDeleteOwner");

        return app;
    }

    private static async Task<IResult> GetMe(HttpContext http, AppDbContext db, CancellationToken ct)
    {
        var email = AuthSetup.VerifiedEmail(http.User)!;
        var business = await OwnedBusiness(db, email, ct);
        return Results.Ok(new MeResponse(email, http.User.IsInRole(AuthSetup.AdminRole), business));
    }

    private static async Task<IResult> GetOwnerStats(
        HttpContext http, [FromQuery] int? days, [FromQuery] bool? today, AppDbContext db, CancellationToken ct)
    {
        var email = AuthSetup.VerifiedEmail(http.User)!;
        var business = await OwnedBusiness(db, email, ct);
        if (business is null)
        {
            return Results.Problem(statusCode: StatusCodes.Status403Forbidden, title: "No business is linked to this account.");
        }

        var now = DateTimeOffset.UtcNow;
        var period = days is > 0 and <= 365 ? days : null;

        var query = db.WhatsAppClicks.AsNoTracking().Where(c => c.BusinessId == business.Id);
        if (today == true)
        {
            var since = StatsEndpoints.StartOfDay(now);
            query = query.Where(c => c.ClickedAt >= since);
        }
        else if (period is int d)
        {
            var since = now.AddDays(-d);
            query = query.Where(c => c.ClickedAt >= since);
        }

        var rows = await query
            .Select(c => new StatRow(c.BusinessId, c.Business.NameEn, c.Product != null ? c.Product.NameEn : null,
                c.Channel, c.Source, c.ClickedAt))
            .ToListAsync(ct);
        var products = await db.Products.AsNoTracking().CountAsync(p => p.BusinessId == business.Id, ct);

        return Results.Ok(StatsEndpoints.Summarise(rows, now, period, 1, products, null, []));
    }

    private static async Task<IResult> ListBusinesses(AppDbContext db, CancellationToken ct) =>
        Results.Ok(await db.Businesses.AsNoTracking()
            .OrderBy(b => b.NameEn)
            .Select(b => new AdminBusiness(b.Id, b.Slug, b.NameEn, b.IsPublished))
            .ToListAsync(ct));

    private static async Task<IResult> ListOwners(AppDbContext db, CancellationToken ct) =>
        Results.Ok(await db.BusinessOwners.AsNoTracking()
            .OrderBy(o => o.Email)
            .Select(o => new OwnerLink(o.Id, o.Email, o.BusinessId, o.Business.NameEn))
            .ToListAsync(ct));

    private static async Task<IResult> CreateOwner(CreateOwnerRequest request, AppDbContext db, CancellationToken ct)
    {
        var email = NormaliseEmail(request.Email);
        if (email is null)
        {
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["email"] = ["Enter a valid email address."] });
        }

        var business = await db.Businesses.AsNoTracking()
            .Where(b => b.Id == request.BusinessId)
            .Select(b => new { b.Id, b.NameEn })
            .FirstOrDefaultAsync(ct);
        if (business is null)
        {
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["businessId"] = ["That business does not exist."] });
        }

        if (await db.BusinessOwners.AnyAsync(o => o.Email == email, ct))
        {
            return Results.Conflict(new { title = "That email is already linked to a business." });
        }

        var link = new BusinessOwner { Email = email, BusinessId = business.Id };
        db.BusinessOwners.Add(link);
        await db.SaveChangesAsync(ct);

        return Results.Created($"/api/admin/owners/{link.Id}", new OwnerLink(link.Id, link.Email, business.Id, business.NameEn));
    }

    private static async Task<IResult> DeleteOwner(int id, AppDbContext db, CancellationToken ct)
    {
        var link = await db.BusinessOwners.FirstOrDefaultAsync(o => o.Id == id, ct);
        if (link is null)
        {
            return Results.NotFound();
        }

        db.BusinessOwners.Remove(link);
        await db.SaveChangesAsync(ct);
        return Results.NoContent();
    }

    private static Task<MeBusiness?> OwnedBusiness(AppDbContext db, string email, CancellationToken ct) =>
        db.BusinessOwners.AsNoTracking()
            .Where(o => o.Email == email)
            .Select(o => new MeBusiness(o.Business.Id, o.Business.Slug, o.Business.NameEn, o.Business.NameAr))
            .FirstOrDefaultAsync(ct);

    /// <summary>Trims and lower-cases an email address. Returns null if it is clearly not one.</summary>
    public static string? NormaliseEmail(string? raw)
    {
        var email = raw?.Trim().ToLowerInvariant();
        if (string.IsNullOrEmpty(email) || email.Length > 254)
        {
            return null;
        }

        var at = email.IndexOf('@');
        if (at <= 0 || at != email.LastIndexOf('@') || at == email.Length - 1 || email.Contains(' '))
        {
            return null;
        }

        return email.IndexOf('.', at) > at + 1 && !email.EndsWith('.') ? email : null;
    }
}
