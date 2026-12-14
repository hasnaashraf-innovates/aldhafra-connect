namespace AlDhafraConnect.Api.Features.ContactClicks;

public static class InstagramLink
{
    private const int MaxHandleLength = 30;

    /// <summary>
    /// Returns a clean Instagram handle (no @, no URL), or null when the value is not a valid handle.
    /// Accepts a handle ("@name"), or a profile link such as "https://www.instagram.com/name?tracking=1".
    /// Handles contain only letters, digits, dots and underscores (up to 30 characters).
    /// </summary>
    public static string? NormalizeHandle(string? input)
    {
        if (string.IsNullOrWhiteSpace(input))
        {
            return null;
        }

        var value = input.Trim();

        if (Uri.TryCreate(value, UriKind.Absolute, out var uri))
        {
            var host = uri.Host;
            if (!host.Equals("instagram.com", StringComparison.OrdinalIgnoreCase)
                && !host.EndsWith(".instagram.com", StringComparison.OrdinalIgnoreCase))
            {
                return null;
            }

            value = uri.AbsolutePath.Trim('/').Split('/')[0];
        }

        value = value.TrimStart('@');

        if (value.Length is 0 or > MaxHandleLength)
        {
            return null;
        }

        return value.All(c => char.IsAsciiLetterOrDigit(c) || c is '.' or '_') ? value : null;
    }

    /// <summary>
    /// Builds the link that opens a direct message chat with the account (Instagram redirects it to the
    /// app or the web chat), or null when the handle is not valid.
    /// </summary>
    public static string? BuildMessageUrl(string? handle) =>
        NormalizeHandle(handle) is { } clean ? $"https://ig.me/m/{clean}" : null;

    /// <summary>Builds the public profile link for a handle, or null when the handle is not valid.</summary>
    public static string? BuildProfileUrl(string? handle) =>
        NormalizeHandle(handle) is { } clean ? $"https://www.instagram.com/{clean}/" : null;
}
