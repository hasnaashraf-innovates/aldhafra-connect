using AlDhafraConnect.Api.Features.Stats;

namespace AlDhafraConnect.Api.Tests;

public class StatsTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 14, 10, 0, 0, TimeSpan.Zero);

    private static StatRow Row(int businessId, string business, string channel, string? source, string? product = null)
        => new(businessId, business, product, channel, source, Now);

    [Theory]
    [InlineData(null, "Website (direct)")]
    [InlineData("", "Website (direct)")]
    [InlineData("web", "Website (direct)")]
    [InlineData("profile", "Website (direct)")]
    [InlineData("product", "Website (direct)")]
    [InlineData("qr", "Business QR code")]
    [InlineData("QR", "Business QR code")]
    [InlineData("qr-liwa-festival", "Festival QR code")]
    [InlineData("liwa-festival", "Festival page")]
    public void Arrival_groups_sources_into_the_stages_of_a_visit(string? source, string expected)
        => Assert.Equal(expected, StatsEndpoints.Arrival(source));

    [Fact]
    public void Empty_pilot_has_zero_totals_and_still_lists_the_festival_businesses()
    {
        var stats = StatsEndpoints.Summarise([], Now, null, 2, 18, "Liwa Festival", [(1, "Aimy"), (2, "Tarika")]);

        Assert.Equal(0, stats.TotalContacts);
        Assert.Empty(stats.ByBusiness);
        Assert.Equal(2, stats.PublishedBusinesses);
        Assert.Equal(18, stats.PublishedProducts);
        Assert.NotNull(stats.Festival);
        Assert.Equal(["Aimy", "Tarika"], stats.Festival!.ListedBusinesses);
        Assert.Equal(0, stats.Festival.ContactsFromFestivalPage);
    }

    [Fact]
    public void Contacts_are_counted_by_channel_business_and_arrival()
    {
        var rows = new[]
        {
            Row(1, "Aimy", "whatsapp", "qr-liwa-festival"),
            Row(1, "Aimy", "whatsapp", "liwa-festival"),
            Row(1, "Aimy", "whatsapp", "profile", "Rose candle"),
            Row(2, "Tarika", "instagram", "qr"),
            Row(3, "Elsewhere", "instagram", "web"),
        };

        var stats = StatsEndpoints.Summarise(rows, Now, 7, 3, 20, "Liwa Festival", [(1, "Aimy"), (2, "Tarika")]);

        Assert.Equal(5, stats.TotalContacts);
        Assert.Equal(3, stats.ContactsWhatsApp);
        Assert.Equal(2, stats.ContactsInstagram);
        Assert.Equal(7, stats.Days);
        Assert.Equal(new NameCount("Aimy", 3), stats.ByBusiness[0]);
        Assert.Contains(new NameCount("Festival QR code", 1), stats.ByArrival);
        Assert.Contains(new NameCount("Festival page", 1), stats.ByArrival);
        Assert.Contains(new NameCount("Aimy - Rose candle", 1), stats.TopProducts);

        // Festival figures: taps that started on the festival page or its QR, and taps on listed businesses.
        Assert.Equal(1, stats.Festival!.ContactsFromFestivalPage);
        Assert.Equal(1, stats.Festival.ContactsFromFestivalQr);
        Assert.Equal(4, stats.Festival.ContactsToListedBusinesses);

        // Festival QR taps are listed for every festival business, including those with none.
        Assert.Equal([new NameCount("Aimy", 1), new NameCount("Tarika", 0)], stats.Festival.QrByBusiness);
    }

    [Fact]
    public void Missing_festival_gives_no_festival_section()
    {
        var stats = StatsEndpoints.Summarise([Row(1, "Aimy", "whatsapp", "qr")], Now, null, 1, 1, null, []);

        Assert.Null(stats.Festival);
        Assert.Equal(1, stats.TotalContacts);
    }

    [Fact]
    public void Top_products_are_limited_to_five()
    {
        var rows = Enumerable.Range(1, 8).Select(i => Row(1, "Aimy", "whatsapp", "product", $"Item {i}")).ToList();

        var stats = StatsEndpoints.Summarise(rows, Now, null, 1, 8, null, []);

        Assert.Equal(5, stats.TopProducts.Count);
    }

    [Fact]
    public void StartOfDay_is_midnight_in_the_uae()
    {
        // 20:37 UTC on 14 Dec is 00:37 on 15 Dec in the UAE, so the day began at 20:00 UTC on 14 Dec.
        var start = StatsEndpoints.StartOfDay(new DateTimeOffset(2026, 12, 14, 20, 37, 0, TimeSpan.Zero));

        Assert.Equal(new DateTimeOffset(2026, 12, 14, 20, 0, 0, TimeSpan.Zero), start);
        Assert.Equal(TimeSpan.Zero, start.Offset);
    }

    [Fact]
    public void StartOfDay_during_the_day_is_the_same_uae_date()
    {
        // 08:00 UTC on 15 Dec is 12:00 in the UAE, so the day began at 20:00 UTC on 14 Dec.
        var start = StatsEndpoints.StartOfDay(new DateTimeOffset(2026, 12, 15, 8, 0, 0, TimeSpan.Zero));

        Assert.Equal(new DateTimeOffset(2026, 12, 14, 20, 0, 0, TimeSpan.Zero), start);
        Assert.Equal(TimeSpan.Zero, start.Offset);
    }
}
