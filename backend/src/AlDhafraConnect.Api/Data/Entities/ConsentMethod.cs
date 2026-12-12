namespace AlDhafraConnect.Api.Data.Entities;

/// <summary>How a business owner gave consent to be published.</summary>
public enum ConsentMethod
{
    WhatsApp = 1,

    /// <summary>Written confirmation (paper or email).</summary>
    Written = 2,

    InPerson = 3,

    /// <summary>Agreed by phone call; the date and a note of what was agreed are kept alongside.</summary>
    Phone = 4,
}
