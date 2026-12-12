using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace AlDhafraConnect.Api.Infrastructure.Import;

/// <summary>Result of uploading one photo.</summary>
public sealed record UploadedImage(string PublicId, string Url);

/// <summary>
/// Uploads photos to Cloudinary with a signed request. The cloud name, API key and API secret come
/// from configuration (user-secrets locally) and are never written to files or logs.
/// </summary>
public sealed class CloudinaryUploader
{
    // Photos are delivered resized and in a modern format, which keeps pages light on phones.
    private const string DeliveryTransformation = "f_auto,q_auto,w_1200";
    private const long MaxBytes = 10 * 1024 * 1024;

    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(120) };

    private readonly string _cloudName;
    private readonly string _apiKey;
    private readonly string _apiSecret;

    public CloudinaryUploader(IConfiguration configuration)
    {
        _cloudName = configuration["Cloudinary:CloudName"] ?? "";
        _apiKey = configuration["Cloudinary:ApiKey"] ?? "";
        _apiSecret = configuration["Cloudinary:ApiSecret"] ?? "";

        if (_cloudName.Length == 0 || _apiKey.Length == 0 || _apiSecret.Length == 0)
        {
            throw new InvalidOperationException(
                "Cloudinary is not configured. Set Cloudinary:CloudName, Cloudinary:ApiKey and Cloudinary:ApiSecret.");
        }
    }

    public async Task<UploadedImage> UploadAsync(string filePath, string publicId, CancellationToken ct = default)
    {
        var info = new FileInfo(filePath);
        if (!info.Exists)
        {
            throw new FileNotFoundException("Photo not found.", filePath);
        }

        if (info.Length > MaxBytes)
        {
            throw new InvalidOperationException($"{info.Name} is larger than 10 MB.");
        }

        var bytes = await File.ReadAllBytesAsync(filePath, ct);

        for (var attempt = 1; ; attempt++)
        {
            try
            {
                return await SendAsync(bytes, info.Name, publicId, ct);
            }
            catch (HttpRequestException) when (attempt < 3)
            {
                await Task.Delay(TimeSpan.FromSeconds(2 * attempt), ct);
            }
        }
    }

    private async Task<UploadedImage> SendAsync(byte[] bytes, string fileName, string publicId, CancellationToken ct)
    {
        var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString(CultureInfo.InvariantCulture);

        // Only these values are signed; the file and the API key are not part of the signature.
        var signature = Sign(
            new SortedDictionary<string, string>
            {
                ["overwrite"] = "true",
                ["public_id"] = publicId,
                ["timestamp"] = timestamp,
            },
            _apiSecret);

        using var form = new MultipartFormDataContent
        {
            { new ByteArrayContent(bytes), "file", fileName },
            { new StringContent(_apiKey), "api_key" },
            { new StringContent(timestamp), "timestamp" },
            { new StringContent(publicId), "public_id" },
            { new StringContent("true"), "overwrite" },
            { new StringContent(signature), "signature" },
        };

        using var response = await Http.PostAsync(
            $"https://api.cloudinary.com/v1_1/{_cloudName}/image/upload", form, ct);
        var body = await response.Content.ReadAsStringAsync(ct);

        if (!response.IsSuccessStatusCode)
        {
            throw new InvalidOperationException(
                $"Cloudinary upload of {fileName} failed ({(int)response.StatusCode}): {ErrorMessage(body)}");
        }

        using var json = JsonDocument.Parse(body);
        var url = json.RootElement.GetProperty("secure_url").GetString()
                  ?? throw new InvalidOperationException("Cloudinary returned no address.");
        var returnedId = json.RootElement.GetProperty("public_id").GetString() ?? publicId;

        return new UploadedImage(returnedId, WithTransformation(url));
    }

    /// <summary>Cloudinary signature: SHA-1 of the sorted "name=value" pairs joined by "&amp;", followed by the secret.</summary>
    internal static string Sign(SortedDictionary<string, string> parameters, string secret)
    {
        var toSign = string.Join("&", parameters.Select(p => $"{p.Key}={p.Value}")) + secret;
        return Convert.ToHexString(SHA1.HashData(Encoding.UTF8.GetBytes(toSign))).ToLowerInvariant();
    }

    /// <summary>Adds the delivery transformation right after "/upload/" in a Cloudinary address.</summary>
    internal static string WithTransformation(string url)
    {
        const string marker = "/upload/";
        var index = url.IndexOf(marker, StringComparison.Ordinal);
        return index < 0
            ? url
            : url.Insert(index + marker.Length, DeliveryTransformation + "/");
    }

    private static string ErrorMessage(string body)
    {
        try
        {
            using var json = JsonDocument.Parse(body);
            return json.RootElement.GetProperty("error").GetProperty("message").GetString() ?? "unknown error";
        }
        catch (Exception ex) when (ex is JsonException or KeyNotFoundException or InvalidOperationException)
        {
            return "unreadable response";
        }
    }
}
