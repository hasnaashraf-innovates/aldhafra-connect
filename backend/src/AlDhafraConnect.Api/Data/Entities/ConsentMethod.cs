namespace AlDhafraConnect.Api.Data.Entities;

/// <summary>How a business owner gave consent to be published.</summary>
public enum ConsentMethod
{
    WhatsApp = 1,

    /// <summary>Written confirmation (paper or email).</summary>
    Written = 2,

    InPerson = 3,
}
