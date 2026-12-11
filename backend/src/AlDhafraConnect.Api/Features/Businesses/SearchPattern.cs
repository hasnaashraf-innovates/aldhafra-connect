namespace AlDhafraConnect.Api.Features.Businesses;

public static class SearchPattern
{
    public const int MaxLength = 100;

    /// <summary>
    /// Builds a "contains" pattern for PostgreSQL ILIKE. The visitor's text is treated as
    /// plain text: the wildcard characters % and _ and the escape character \ are escaped.
    /// </summary>
    public static string Contains(string text)
    {
        var trimmed = text.Trim();
        if (trimmed.Length > MaxLength)
        {
            trimmed = trimmed[..MaxLength];
        }

        var escaped = trimmed
            .Replace("\\", "\\\\", StringComparison.Ordinal)
            .Replace("%", "\\%", StringComparison.Ordinal)
            .Replace("_", "\\_", StringComparison.Ordinal);

        return $"%{escaped}%";
    }
}
