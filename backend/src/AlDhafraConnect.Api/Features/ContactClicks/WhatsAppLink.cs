namespace AlDhafraConnect.Api.Features.ContactClicks;

public static class WhatsAppLink
{
    /// <summary>
    /// Builds a wa.me link from a phone number. Only digits are kept. Returns null when the
    /// result is not a plausible international number (8 to 15 digits).
    /// </summary>
    public static string? Build(string? phoneNumber, string message)
    {
        if (string.IsNullOrWhiteSpace(phoneNumber))
        {
            return null;
        }

        var digits = new string(phoneNumber.Where(char.IsAsciiDigit).ToArray());
        if (digits.Length is < 8 or > 15)
        {
            return null;
        }

        return $"https://wa.me/{digits}?text={Uri.EscapeDataString(message)}";
    }
}
