namespace AlDhafraConnect.Api.Features.ContactClicks;

/// <summary>Where a visitor is sent when they press the contact button.</summary>
public sealed record ContactTarget(string Channel, string Url);

public static class ContactChannels
{
    public const string WhatsApp = "whatsapp";
    public const string Instagram = "instagram";
}

public static class ContactResolver
{
    /// <summary>
    /// Chooses the contact option for a business: WhatsApp when it has a usable number,
    /// otherwise a direct message chat on Instagram. Returns null when neither can be used.
    /// </summary>
    public static ContactTarget? Resolve(string? whatsAppNumber, string? instagram, string whatsAppMessage)
    {
        var whatsApp = WhatsAppLink.Build(whatsAppNumber, whatsAppMessage);
        if (whatsApp is not null)
        {
            return new ContactTarget(ContactChannels.WhatsApp, whatsApp);
        }

        var chat = InstagramLink.BuildMessageUrl(instagram);
        return chat is null ? null : new ContactTarget(ContactChannels.Instagram, chat);
    }
}
