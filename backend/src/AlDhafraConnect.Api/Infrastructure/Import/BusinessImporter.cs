using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using AlDhafraConnect.Api.Data;
using AlDhafraConnect.Api.Data.Entities;
using AlDhafraConnect.Api.Features.ContactClicks;
using Microsoft.EntityFrameworkCore;

namespace AlDhafraConnect.Api.Infrastructure.Import;

public sealed record ConsentSpec(string Date, string Method, string? Note);

public sealed record ProductSpec(
    string NameEn,
    string? NameAr,
    string DescriptionEn,
    string? DescriptionAr,
    decimal? PriceFrom,
    bool IsCustomisable,
    List<string>? Photos);

/// <summary>Describes one real business to load. The file lives outside the repository.</summary>
public sealed record ImportSpec(
    string Slug,
    string NameEn,
    string? NameAr,
    string Category,
    string Area,
    string DescriptionEn,
    string? DescriptionAr,
    string? ServiceAreaEn,
    string? ServiceAreaAr,
    string? OfferEn,
    string? OfferAr,
    List<string>? Events,
    string? Instagram,
    string? WhatsAppNumberFile,
    string PhotosFolder,
    List<string>? BusinessPhotos,
    ConsentSpec Consent,
    bool Publish,
    List<ProductSpec> Products);

/// <summary>
/// Loads one real business (details, products and photos) into the database the application is
/// configured to use. Photos are uploaded to Cloudinary. Running it again replaces the business.
/// Run with: dotnet run -- --import-business "path\to\business.json"
/// </summary>
public static class BusinessImporter
{
    public const string Argument = "--import-business";
    public const string AllowProductionArgument = "--allow-production";

    private static readonly Regex SlugPattern = new("^[a-z0-9]+(-[a-z0-9]+)*$", RegexOptions.Compiled);
    private static readonly Regex UnsafeIdChars = new("[^A-Za-z0-9_-]", RegexOptions.Compiled);

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        ReadCommentHandling = JsonCommentHandling.Skip,
        AllowTrailingCommas = true,
    };

    public static async Task<int> RunAsync(
        string specPath, AppDbContext db, CloudinaryUploader uploader, CancellationToken ct = default)
    {
        var spec = Load(specPath);
        var baseDir = Path.GetDirectoryName(Path.GetFullPath(specPath))!;

        var business = await BuildAsync(spec, baseDir, db, ct);
        var photoFolder = Path.GetFullPath(Path.Combine(baseDir, spec.PhotosFolder));

        // Upload every photo once, then reuse its address for the business gallery and products.
        var uploaded = new Dictionary<string, UploadedImage>(StringComparer.OrdinalIgnoreCase);
        var allPhotos = (spec.BusinessPhotos ?? [])
            .Concat(spec.Products.SelectMany(p => p.Photos ?? []))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        foreach (var name in allPhotos)
        {
            var path = Path.Combine(photoFolder, name);
            var id = $"aldhafra-connect/{spec.Slug}/{UnsafeIdChars.Replace(Path.GetFileNameWithoutExtension(name), "_")}";
            uploaded[name] = await uploader.UploadAsync(path, id, ct);
            Console.WriteLine($"  uploaded {name}");
        }

        business.Images = (spec.BusinessPhotos ?? [])
            .Select((name, i) => ToImage(uploaded[name], i))
            .ToList();

        for (var i = 0; i < spec.Products.Count; i++)
        {
            business.Products[i].Images = (spec.Products[i].Photos ?? [])
                .Select((name, order) => ToImage(uploaded[name], order))
                .ToList();
        }

        // Replace any earlier copy so the command can be run again.
        var old = await db.Businesses.Where(b => b.Slug == spec.Slug).ToListAsync(ct);
        db.Businesses.RemoveRange(old);
        await db.SaveChangesAsync(ct);

        db.Businesses.Add(business);
        await db.SaveChangesAsync(ct);

        Console.WriteLine(
            $"Loaded '{spec.NameEn}' ({(spec.Publish ? "published" : "NOT published")}): " +
            $"{business.Products.Count} products, {allPhotos.Count} photos.");
        return 0;
    }

    private static ImportSpec Load(string path)
    {
        if (!File.Exists(path))
        {
            throw new FileNotFoundException("Business file not found.", path);
        }

        return JsonSerializer.Deserialize<ImportSpec>(File.ReadAllText(path), JsonOptions)
               ?? throw new InvalidOperationException("The business file is empty.");
    }

    private static async Task<Business> BuildAsync(ImportSpec spec, string baseDir, AppDbContext db, CancellationToken ct)
    {
        if (!SlugPattern.IsMatch(spec.Slug))
        {
            throw new InvalidOperationException("slug must use lower-case letters, digits and hyphens only.");
        }

        var category = await db.Categories.FirstOrDefaultAsync(c => c.NameEn == spec.Category, ct)
                       ?? throw new InvalidOperationException($"Unknown category '{spec.Category}'.");
        var area = await db.Areas.FirstOrDefaultAsync(a => a.NameEn == spec.Area, ct)
                   ?? throw new InvalidOperationException($"Unknown area '{spec.Area}'.");

        if (!Enum.TryParse<ConsentMethod>(spec.Consent.Method, ignoreCase: true, out var method))
        {
            throw new InvalidOperationException($"Unknown consent method '{spec.Consent.Method}'.");
        }

        if (!DateOnly.TryParseExact(spec.Consent.Date, "yyyy-MM-dd", CultureInfo.InvariantCulture,
                DateTimeStyles.None, out var consentDate))
        {
            throw new InvalidOperationException("consent.date must look like 2026-12-10.");
        }

        string? instagram = null;
        if (!string.IsNullOrWhiteSpace(spec.Instagram))
        {
            instagram = InstagramLink.NormalizeHandle(spec.Instagram)
                        ?? throw new InvalidOperationException("instagram is not a valid handle or profile link.");
        }

        var whatsApp = ReadNumber(spec.WhatsAppNumberFile, baseDir);

        // Events the business is shown against (for example "liwa-festival") must already exist.
        var events = new List<Event>();
        foreach (var eventSlug in (spec.Events ?? []).Distinct())
        {
            events.Add(await db.Events.FirstOrDefaultAsync(e => e.Slug == eventSlug, ct)
                       ?? throw new InvalidOperationException($"Unknown event '{eventSlug}'."));
        }

        if (spec.Publish && whatsApp is null && instagram is null)
        {
            throw new InvalidOperationException("A published business needs a WhatsApp number or an Instagram handle.");
        }

        var photoFolder = Path.GetFullPath(Path.Combine(baseDir, spec.PhotosFolder));
        var missing = (spec.BusinessPhotos ?? [])
            .Concat(spec.Products.SelectMany(p => p.Photos ?? []))
            .Where(name => !File.Exists(Path.Combine(photoFolder, name)))
            .Distinct()
            .ToList();
        if (missing.Count > 0)
        {
            throw new InvalidOperationException("Photos not found: " + string.Join(", ", missing));
        }

        return new Business
        {
            Slug = spec.Slug,
            NameEn = spec.NameEn,
            NameAr = spec.NameAr,
            CategoryId = category.Id,
            AreaId = area.Id,
            DescriptionEn = spec.DescriptionEn,
            DescriptionAr = spec.DescriptionAr,
            ServiceAreaEn = spec.ServiceAreaEn,
            ServiceAreaAr = spec.ServiceAreaAr,
            OfferEn = spec.OfferEn,
            OfferAr = spec.OfferAr,
            Events = events,
            WhatsAppNumber = whatsApp,
            Instagram = instagram,
            IsPublished = spec.Publish,
            ConsentDate = consentDate,
            ConsentMethod = method,
            ConsentNote = spec.Consent.Note,
            Products = spec.Products.Select(p => new Product
            {
                NameEn = p.NameEn,
                NameAr = p.NameAr,
                DescriptionEn = p.DescriptionEn,
                DescriptionAr = p.DescriptionAr,
                PriceFrom = p.PriceFrom,
                IsCustomisable = p.IsCustomisable,
            }).ToList(),
        };
    }

    /// <summary>Reads a WhatsApp number from a separate local file, so it never sits in the business file.</summary>
    private static string? ReadNumber(string? file, string baseDir)
    {
        if (string.IsNullOrWhiteSpace(file))
        {
            return null;
        }

        var path = Path.Combine(baseDir, file);
        if (!File.Exists(path))
        {
            throw new FileNotFoundException("WhatsApp number file not found.", path);
        }

        var digits = new string(File.ReadAllText(path).Where(char.IsAsciiDigit).ToArray());
        return WhatsAppLink.Build(digits, "x") is null
            ? throw new InvalidOperationException("The WhatsApp number file does not contain a usable number.")
            : digits;
    }

    private static Image ToImage(UploadedImage uploaded, int order) => new()
    {
        Url = uploaded.Url,
        CloudinaryPublicId = uploaded.PublicId,
        SortOrder = order,
    };
}
