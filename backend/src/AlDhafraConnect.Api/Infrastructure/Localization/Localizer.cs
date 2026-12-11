namespace AlDhafraConnect.Api.Infrastructure.Localization;

/// <summary>
/// Picks the English or Arabic text for a response. The MVP is English-first:
/// Arabic is used only when it was requested (?lang=ar) and the Arabic text exists.
/// </summary>
public static class Localizer
{
    public const string English = "en";
    public const string Arabic = "ar";

    /// <summary>Returns "ar" for Arabic requests and "en" for everything else.</summary>
    public static string Normalize(string? lang) =>
        string.Equals(lang?.Trim(), Arabic, StringComparison.OrdinalIgnoreCase) ? Arabic : English;

    /// <summary>Returns the Arabic text when requested and available, otherwise the English text.</summary>
    public static string Pick(string english, string? arabic, string lang) =>
        lang == Arabic && !string.IsNullOrWhiteSpace(arabic) ? arabic : english;

    /// <summary>Same as <see cref="Pick"/> for optional text.</summary>
    public static string? PickOptional(string? english, string? arabic, string lang) =>
        lang == Arabic && !string.IsNullOrWhiteSpace(arabic) ? arabic : english;
}
