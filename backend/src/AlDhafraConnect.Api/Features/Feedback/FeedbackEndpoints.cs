using AlDhafraConnect.Api.Data;
using AlDhafraConnect.Api.Data.Entities;
using AlDhafraConnect.Api.Features.Accounts;
using Microsoft.EntityFrameworkCore;

namespace AlDhafraConnect.Api.Features.Feedback;

public sealed record ReviewView(int Id, string Name, int Stars, string? Comment, DateTimeOffset CreatedAt);

/// <summary>What anyone may see about a product: the like count and the published reviews. Dislikes are not part of it.</summary>
public sealed record FeedbackView(int Likes, int ReviewCount, double? AverageStars, IReadOnlyList<ReviewView> Reviews);

public sealed record MyReview(int Id, int Stars, string? Comment, string DisplayName);

/// <summary>My vote and review on one product, and the name I used in my most recent review (on any product), to pre-fill the form.</summary>
public sealed record MyFeedback(int Vote, MyReview? Review, string? SuggestedName);

public sealed record VoteRequest(int Value);

public sealed record ReviewRequest(int Stars, string? Comment, string? DisplayName);

public sealed record TopLikedProduct(
    int ProductId, string Name, string? NameAr, string BusinessSlug, string BusinessName, string? BusinessNameAr,
    string? Image, int Likes);

/// <summary>Per-product figures for an owner (own business) or the admin (all). Dislikes are shown only here.</summary>
public sealed record ProductFeedbackRow(
    int ProductId, string Product, string Business, int Likes, int Dislikes, int Reviews, double? AverageStars);

public static class FeedbackEndpoints
{
    public const int MaxCommentLength = 1000;
    public const int MinNameLength = 2;
    public const int MaxNameLength = 40;
    private const int MaxReviewsShown = 50;

    /// <summary>Public reads: like counts, published reviews and the most liked products. Need no sign-in.</summary>
    public static IEndpointRouteBuilder MapFeedbackReadEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/products/{id:int}/feedback", GetFeedback)
            .WithName("GetProductFeedback").WithTags("Feedback");
        app.MapGet("/api/stats/top-liked", GetTopLiked)
            .WithName("GetTopLikedProducts").WithTags("Stats");
        return app;
    }

    /// <summary>Signed-in actions: vote, write or delete your own review, and the owner and admin figures.</summary>
    public static IEndpointRouteBuilder MapFeedbackAccountEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/me/products/{id:int}/feedback", GetMine)
            .RequireAuthorization(AuthSetup.VerifiedPolicy).WithName("GetMyFeedback").WithTags("Feedback");
        app.MapPut("/api/me/products/{id:int}/vote", PutVote)
            .RequireAuthorization(AuthSetup.VerifiedPolicy).WithName("VoteOnProduct").WithTags("Feedback");
        app.MapPut("/api/me/products/{id:int}/review", PutReview)
            .RequireAuthorization(AuthSetup.VerifiedPolicy).WithName("ReviewProduct").WithTags("Feedback");
        app.MapDelete("/api/me/products/{id:int}/review", DeleteMyReview)
            .RequireAuthorization(AuthSetup.VerifiedPolicy).WithName("DeleteMyReview").WithTags("Feedback");
        app.MapGet("/api/owner/feedback", GetOwnerFeedback)
            .RequireAuthorization(AuthSetup.VerifiedPolicy).WithName("GetOwnerFeedback").WithTags("Feedback");
        app.MapDelete("/api/admin/reviews/{id:int}", DeleteAnyReview)
            .RequireAuthorization(AuthSetup.AdminPolicy).WithName("AdminDeleteReview").WithTags("Admin");
        return app;
    }

    private static Task<bool> Visible(AppDbContext db, int productId, CancellationToken ct) =>
        db.Products.AsNoTracking().AnyAsync(p => p.Id == productId && p.Business.IsPublished, ct);

    private static async Task<IResult> GetFeedback(int id, AppDbContext db, CancellationToken ct)
    {
        if (!await Visible(db, id, ct)) return Results.NotFound();

        var likes = await db.ProductVotes.AsNoTracking().CountAsync(v => v.ProductId == id && v.Value > 0, ct);
        var reviews = await db.ProductReviews.AsNoTracking()
            .Where(r => r.ProductId == id)
            .OrderByDescending(r => r.CreatedAt).ThenByDescending(r => r.Id)
            .Select(r => new ReviewView(r.Id, r.DisplayName, r.Stars, r.Comment, r.CreatedAt))
            .ToListAsync(ct);

        double? average = reviews.Count == 0 ? null : Math.Round(reviews.Average(r => r.Stars), 1);
        return Results.Ok(new FeedbackView(likes, reviews.Count, average, reviews.Take(MaxReviewsShown).ToList()));
    }

    private static async Task<IResult> GetTopLiked(AppDbContext db, CancellationToken ct)
    {
        var top = await db.ProductVotes.AsNoTracking()
            .Where(v => v.Value > 0 && v.Product.Business.IsPublished)
            .GroupBy(v => v.ProductId)
            .Select(g => new { ProductId = g.Key, Likes = g.Count() })
            .OrderByDescending(x => x.Likes).ThenBy(x => x.ProductId)
            .Take(3)
            .ToListAsync(ct);

        var ids = top.Select(t => t.ProductId).ToList();
        var details = await db.Products.AsNoTracking()
            .Where(p => ids.Contains(p.Id))
            .Select(p => new
            {
                p.Id, p.NameEn, p.NameAr,
                BusinessSlug = p.Business.Slug, BusinessName = p.Business.NameEn, BusinessNameAr = p.Business.NameAr,
                Image = p.Images.OrderBy(i => i.SortOrder).Select(i => i.Url).FirstOrDefault(),
            })
            .ToListAsync(ct);

        return Results.Ok(top
            .Join(details, t => t.ProductId, d => d.Id, (t, d) => new TopLikedProduct(
                d.Id, d.NameEn, d.NameAr, d.BusinessSlug, d.BusinessName, d.BusinessNameAr, d.Image, t.Likes))
            .ToList());
    }

    private static async Task<IResult> GetMine(int id, HttpContext http, AppDbContext db, CancellationToken ct)
    {
        if (!await Visible(db, id, ct)) return Results.NotFound();
        var email = AuthSetup.VerifiedEmail(http.User)!;

        var vote = await db.ProductVotes.AsNoTracking()
            .Where(v => v.ProductId == id && v.Email == email).Select(v => (int?)v.Value).FirstOrDefaultAsync(ct);
        var review = await db.ProductReviews.AsNoTracking()
            .Where(r => r.ProductId == id && r.Email == email)
            .Select(r => new MyReview(r.Id, r.Stars, r.Comment, r.DisplayName)).FirstOrDefaultAsync(ct);
        // The name this account used last time, from its own reviews only, so it never leaks to another account.
        var suggested = await db.ProductReviews.AsNoTracking()
            .Where(r => r.Email == email)
            .OrderByDescending(r => r.CreatedAt).ThenByDescending(r => r.Id)
            .Select(r => r.DisplayName).FirstOrDefaultAsync(ct);
        return Results.Ok(new MyFeedback(vote ?? 0, review, suggested));
    }

    private static async Task<IResult> PutVote(int id, VoteRequest request, HttpContext http, AppDbContext db, CancellationToken ct)
    {
        if (request.Value is < -1 or > 1)
        {
            return Problem("value", "Use 1 to like, -1 to dislike, or 0 to remove your vote.");
        }

        if (!await Visible(db, id, ct)) return Results.NotFound();
        var email = AuthSetup.VerifiedEmail(http.User)!;

        var vote = await db.ProductVotes.FirstOrDefaultAsync(v => v.ProductId == id && v.Email == email, ct);
        if (request.Value == 0)
        {
            if (vote is not null) db.ProductVotes.Remove(vote);
        }
        else if (vote is null)
        {
            db.ProductVotes.Add(new ProductVote { Email = email, ProductId = id, Value = request.Value });
        }
        else
        {
            vote.Value = request.Value;
        }

        await db.SaveChangesAsync(ct);
        return Results.Ok(new MyFeedback(request.Value, null, null));
    }

    private static async Task<IResult> PutReview(int id, ReviewRequest request, HttpContext http, AppDbContext db, CancellationToken ct)
    {
        if (request.Stars is < 1 or > 5) return Problem("stars", "Choose 1 to 5 stars.");

        var name = CleanLine(request.DisplayName);
        if (name is null || name.Length < MinNameLength || name.Length > MaxNameLength)
        {
            return Problem("displayName", $"Enter a name of {MinNameLength} to {MaxNameLength} characters.");
        }

        var comment = CleanComment(request.Comment);
        if (comment is not null && comment.Length > MaxCommentLength)
        {
            return Problem("comment", $"The comment can be at most {MaxCommentLength} characters.");
        }

        if (!await Visible(db, id, ct)) return Results.NotFound();
        var email = AuthSetup.VerifiedEmail(http.User)!;

        var review = await db.ProductReviews.FirstOrDefaultAsync(r => r.ProductId == id && r.Email == email, ct);
        if (review is null)
        {
            review = new ProductReview { Email = email, ProductId = id };
            db.ProductReviews.Add(review);
        }

        review.Stars = request.Stars;
        review.Comment = comment;
        review.DisplayName = name;
        review.CreatedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);
        return Results.Ok(new MyReview(review.Id, review.Stars, review.Comment, review.DisplayName));
    }

    private static async Task<IResult> DeleteMyReview(int id, HttpContext http, AppDbContext db, CancellationToken ct)
    {
        var email = AuthSetup.VerifiedEmail(http.User)!;
        var review = await db.ProductReviews.FirstOrDefaultAsync(r => r.ProductId == id && r.Email == email, ct);
        if (review is null) return Results.NotFound();
        db.ProductReviews.Remove(review);
        await db.SaveChangesAsync(ct);
        return Results.NoContent();
    }

    private static async Task<IResult> DeleteAnyReview(int id, AppDbContext db, CancellationToken ct)
    {
        var review = await db.ProductReviews.FirstOrDefaultAsync(r => r.Id == id, ct);
        if (review is null) return Results.NotFound();
        db.ProductReviews.Remove(review);
        await db.SaveChangesAsync(ct);
        return Results.NoContent();
    }

    /// <summary>The admin sees every product; an owner sees only their own business's products. Anyone else gets 403.</summary>
    private static async Task<IResult> GetOwnerFeedback(HttpContext http, AppDbContext db, CancellationToken ct)
    {
        var email = AuthSetup.VerifiedEmail(http.User)!;
        var isAdmin = http.User.IsInRole(AuthSetup.AdminRole);

        var ownedBusinessId = await db.BusinessOwners.AsNoTracking()
            .Where(o => o.Email == email).Select(o => (int?)o.BusinessId).FirstOrDefaultAsync(ct);
        if (!isAdmin && ownedBusinessId is null)
        {
            return Results.Problem(statusCode: StatusCodes.Status403Forbidden, title: "No business is linked to this account.");
        }

        var products = await db.Products.AsNoTracking()
            .Where(p => isAdmin || p.BusinessId == ownedBusinessId)
            .OrderBy(p => p.Business.NameEn).ThenBy(p => p.NameEn)
            .Select(p => new { p.Id, p.NameEn, Business = p.Business.NameEn })
            .ToListAsync(ct);

        var ids = products.Select(p => p.Id).ToList();
        var votes = await db.ProductVotes.AsNoTracking().Where(v => ids.Contains(v.ProductId))
            .Select(v => new { v.ProductId, v.Value }).ToListAsync(ct);
        var reviews = await db.ProductReviews.AsNoTracking().Where(r => ids.Contains(r.ProductId))
            .Select(r => new { r.ProductId, r.Stars }).ToListAsync(ct);

        return Results.Ok(products.Select(p =>
        {
            var mine = reviews.Where(r => r.ProductId == p.Id).ToList();
            return new ProductFeedbackRow(
                p.Id, p.NameEn, p.Business,
                votes.Count(v => v.ProductId == p.Id && v.Value > 0),
                votes.Count(v => v.ProductId == p.Id && v.Value < 0),
                mine.Count,
                mine.Count == 0 ? null : Math.Round(mine.Average(r => r.Stars), 1));
        }).ToList());
    }

    private static IResult Problem(string field, string message) =>
        Results.ValidationProblem(new Dictionary<string, string[]> { [field] = [message] });

    /// <summary>A single trimmed line with spaces collapsed. Null if empty or it contains control characters.</summary>
    public static string? CleanLine(string? raw)
    {
        var text = raw?.Trim();
        if (string.IsNullOrEmpty(text) || text.Any(char.IsControl)) return null;
        return string.Join(' ', text.Split(' ', StringSplitOptions.RemoveEmptyEntries));
    }

    /// <summary>A trimmed comment where line breaks are kept. Null if empty. Control characters other than line breaks are removed.</summary>
    public static string? CleanComment(string? raw)
    {
        var text = new string((raw ?? "").Replace("\r\n", "\n").Replace('\r', '\n')
            .Where(c => c == '\n' || !char.IsControl(c)).ToArray()).Trim();
        return text.Length == 0 ? null : text;
    }
}
