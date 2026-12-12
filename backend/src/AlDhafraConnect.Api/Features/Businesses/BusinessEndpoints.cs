using AlDhafraConnect.Api.Data;
using AlDhafraConnect.Api.Features.ContactClicks;
using AlDhafraConnect.Api.Features.Lookups;
using AlDhafraConnect.Api.Infrastructure.Localization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AlDhafraConnect.Api.Features.Businesses;

public static class BusinessEndpoints
{
    private const int DefaultPageSize = 12;
    private const int MaxPageSize = 50;
    private const int SummaryDescriptionLength = 160;

    public static IEndpointRouteBuilder MapBusinessEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/businesses").WithTags("Businesses");

        // Browse, filter and search. Only published businesses are ever returned.
        group.MapGet("", ListBusinesses).WithName("ListBusinesses");

        // One business with its products and photos.
        group.MapGet("/{slug}", GetBusiness).WithName("GetBusiness");

        return app;
    }

    private static async Task<IResult> ListBusinesses(
        [AsParameters] BusinessListQuery query,
        AppDbContext db,
        CancellationToken ct)
    {
        var language = Localizer.Normalize(query.Lang);
        var page = Math.Max(query.Page ?? 1, 1);
        var pageSize = Math.Clamp(query.PageSize ?? DefaultPageSize, 1, MaxPageSize);

        var businesses = db.Businesses.AsNoTracking().Where(b => b.IsPublished);

        if (query.Category is int categoryId)
        {
            businesses = businesses.Where(b => b.CategoryId == categoryId);
        }

        if (query.Area is int areaId)
        {
            businesses = businesses.Where(b => b.AreaId == areaId);
        }

        if (!string.IsNullOrWhiteSpace(query.Q))
        {
            var pattern = SearchPattern.Contains(query.Q);
            businesses = businesses.Where(b =>
                EF.Functions.ILike(b.NameEn, pattern)
                || (b.NameAr != null && EF.Functions.ILike(b.NameAr, pattern))
                || EF.Functions.ILike(b.DescriptionEn, pattern)
                || (b.DescriptionAr != null && EF.Functions.ILike(b.DescriptionAr, pattern))
                || b.Products.Any(p =>
                    EF.Functions.ILike(p.NameEn, pattern)
                    || (p.NameAr != null && EF.Functions.ILike(p.NameAr, pattern))));
        }

        var total = await businesses.CountAsync(ct);

        var items = await ProjectSummariesAsync(
            businesses
                .OrderBy(b => b.NameEn).ThenBy(b => b.Id)
                .Skip((page - 1) * pageSize)
                .Take(pageSize),
            language, ct);

        return Results.Ok(new PagedResult<BusinessSummary>(items, page, pageSize, total));
    }

    private static async Task<IResult> GetBusiness(
        string slug,
        [FromQuery] string? lang,
        AppDbContext db,
        CancellationToken ct)
    {
        var language = Localizer.Normalize(lang);

        var business = await db.Businesses.AsNoTracking()
            .Where(b => b.IsPublished && b.Slug == slug)
            .Select(b => new
            {
                b.Id,
                b.Slug,
                b.NameEn,
                b.NameAr,
                b.DescriptionEn,
                b.DescriptionAr,
                b.ServiceAreaEn,
                b.ServiceAreaAr,
                b.OfferEn,
                b.OfferAr,
                b.Instagram,
                b.WhatsAppNumber, // read only to choose the contact channel; never returned
                CategoryId = b.Category.Id,
                CategoryEn = b.Category.NameEn,
                CategoryAr = b.Category.NameAr,
                AreaId = b.Area.Id,
                AreaEn = b.Area.NameEn,
                AreaAr = b.Area.NameAr,
                Images = b.Images.OrderBy(i => i.SortOrder).ThenBy(i => i.Id)
                    .Select(i => i.Url).ToList(),
                Products = b.Products.OrderBy(p => p.Id).Select(p => new
                {
                    p.Id,
                    p.NameEn,
                    p.NameAr,
                    p.DescriptionEn,
                    p.DescriptionAr,
                    p.PriceFrom,
                    p.IsCustomisable,
                    Images = p.Images.OrderBy(i => i.SortOrder).ThenBy(i => i.Id)
                        .Select(i => i.Url).ToList()
                }).ToList()
            })
            .FirstOrDefaultAsync(ct);

        if (business is null)
        {
            return Results.NotFound();
        }

        // Visitors contact the business through a tracked link that records a contact click and
        // then opens WhatsApp (when the business has a number) or its Instagram profile.
        // The WhatsApp number itself is never returned.
        var contact = ContactResolver.Resolve(business.WhatsAppNumber, business.Instagram, string.Empty);

        var detail = new BusinessDetail(
            business.Id,
            business.Slug,
            Localizer.Pick(business.NameEn, business.NameAr, language),
            Localizer.Pick(business.DescriptionEn, business.DescriptionAr, language),
            new LookupItem(business.CategoryId, Localizer.Pick(business.CategoryEn, business.CategoryAr, language)),
            new LookupItem(business.AreaId, Localizer.Pick(business.AreaEn, business.AreaAr, language)),
            Localizer.PickOptional(business.ServiceAreaEn, business.ServiceAreaAr, language),
            Localizer.PickOptional(business.OfferEn, business.OfferAr, language),
            InstagramLink.NormalizeHandle(business.Instagram),
            contact is null ? null : $"/api/go/contact/{business.Id}",
            contact?.Channel,
            business.Images,
            business.Products.Select(p => new ProductItem(
                p.Id,
                Localizer.Pick(p.NameEn, p.NameAr, language),
                Localizer.Pick(p.DescriptionEn, p.DescriptionAr, language),
                p.PriceFrom,
                p.IsCustomisable,
                p.Images)).ToList());

        return Results.Ok(detail);
    }

    /// <summary>
    /// Turns businesses into list cards, keeping the order of the query it is given.
    /// Used by the business list and by the event page.
    /// </summary>
    internal static async Task<List<BusinessSummary>> ProjectSummariesAsync(
        IQueryable<Data.Entities.Business> query, string language, CancellationToken ct)
    {
        var rows = await query
            .Select(b => new
            {
                b.Id,
                b.Slug,
                b.NameEn,
                b.NameAr,
                b.DescriptionEn,
                b.DescriptionAr,
                b.ServiceAreaEn,
                b.ServiceAreaAr,
                b.OfferEn,
                b.OfferAr,
                CategoryId = b.Category.Id,
                CategoryEn = b.Category.NameEn,
                CategoryAr = b.Category.NameAr,
                AreaId = b.Area.Id,
                AreaEn = b.Area.NameEn,
                AreaAr = b.Area.NameAr,
                ImageUrl = b.Images.OrderBy(i => i.SortOrder).ThenBy(i => i.Id)
                    .Select(i => i.Url).FirstOrDefault(),
                ProductCount = b.Products.Count
            })
            .ToListAsync(ct);

        return rows.Select(r => new BusinessSummary(
            r.Id,
            r.Slug,
            Localizer.Pick(r.NameEn, r.NameAr, language),
            Truncate(Localizer.Pick(r.DescriptionEn, r.DescriptionAr, language), SummaryDescriptionLength),
            new LookupItem(r.CategoryId, Localizer.Pick(r.CategoryEn, r.CategoryAr, language)),
            new LookupItem(r.AreaId, Localizer.Pick(r.AreaEn, r.AreaAr, language)),
            Localizer.PickOptional(r.ServiceAreaEn, r.ServiceAreaAr, language),
            r.ImageUrl,
            r.ProductCount,
            Localizer.PickOptional(r.OfferEn, r.OfferAr, language))).ToList();
    }

    private static string Truncate(string text, int maxLength) =>
        text.Length <= maxLength ? text : text[..(maxLength - 1)].TrimEnd() + "…";
}

public sealed record BusinessListQuery(
    int? Category,
    int? Area,
    string? Q,
    string? Lang,
    int? Page,
    int? PageSize);

public sealed record PagedResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int Total);

public sealed record BusinessSummary(
    int Id,
    string Slug,
    string Name,
    string Description,
    LookupItem Category,
    LookupItem Area,
    string? ServiceArea,
    string? ImageUrl,
    int ProductCount,
    string? Offer);

public sealed record ProductItem(
    int Id,
    string Name,
    string Description,
    decimal? PriceFrom,
    bool IsCustomisable,
    IReadOnlyList<string> Images);

public sealed record BusinessDetail(
    int Id,
    string Slug,
    string Name,
    string Description,
    LookupItem Category,
    LookupItem Area,
    string? ServiceArea,
    string? Offer,
    string? Instagram,
    string? ContactUrl,
    string? ContactChannel,
    IReadOnlyList<string> Images,
    IReadOnlyList<ProductItem> Products);
