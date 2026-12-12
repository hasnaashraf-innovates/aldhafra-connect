using AlDhafraConnect.Api.Features.ContactClicks;
using AlDhafraConnect.Api.Infrastructure.Reports;

namespace AlDhafraConnect.Api.Tests;

public class ClickReportTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 14, 10, 0, 0, TimeSpan.Zero);

    [Fact]
    public void Empty_report_says_there_are_no_clicks_and_keeps_the_honesty_note()
    {
        var text = ClickReport.Format([], Now, null);

        Assert.Contains("Total clicks: 0", text);
        Assert.Contains("does not prove that a message was sent", text);
        Assert.DoesNotContain("By business", text);
    }

    [Fact]
    public void Report_counts_clicks_per_channel_source_business_product_and_day()
    {
        ClickRow[] rows =
        [
            new("Candle Shop", "Rose candle", "whatsapp", "qr", new(2026, 12, 14, 8, 0, 0, TimeSpan.Zero)),
            new("Candle Shop", null, "whatsapp", "qr-liwa-festival", new(2026, 12, 14, 9, 0, 0, TimeSpan.Zero)),
            new("Candle Shop", "Rose candle", "whatsapp", null, new(2026, 12, 13, 9, 0, 0, TimeSpan.Zero)),
            new("Herbal Care", null, "instagram", "profile", new(2026, 12, 13, 12, 0, 0, TimeSpan.Zero)),
        ];

        var text = ClickReport.Format(rows, Now, 7);

        Assert.Contains("Period: last 7 day(s)", text);
        Assert.Contains("Total clicks: 4", text);
        Assert.Contains("   3  whatsapp", text);
        Assert.Contains("   1  instagram", text);
        Assert.Contains("   1  qr-liwa-festival", text);
        Assert.Contains("   1  web", text); // a click with no source counts as a direct web visit
        Assert.Contains("   3  Candle Shop", text);
        Assert.Contains("   2  Candle Shop - Rose candle", text);
        Assert.Contains("   2  2026-12-14", text);
        Assert.Contains("   2  2026-12-13", text);
    }

    [Theory]
    [InlineData("qr", "qr")]
    [InlineData("qr-liwa-festival", "qr-liwa-festival")]
    [InlineData("QR code!", "QRcode")]
    [InlineData("<script>", "script")]
    [InlineData("", "web")]
    [InlineData(null, "web")]
    public void Source_is_cleaned_before_it_is_stored(string? input, string expected) =>
        Assert.Equal(expected, ContactClickEndpoints.CleanSource(input));
}
