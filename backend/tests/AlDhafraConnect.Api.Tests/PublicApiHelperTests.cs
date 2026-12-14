using AlDhafraConnect.Api.Infrastructure.Import;
using AlDhafraConnect.Api.Features.Businesses;
using AlDhafraConnect.Api.Features.ContactClicks;
using AlDhafraConnect.Api.Infrastructure.Localization;

namespace AlDhafraConnect.Api.Tests;

public class LocalizerTests
{
    [Theory]
    [InlineData("ar", "ar")]
    [InlineData("AR", "ar")]
    [InlineData(" ar ", "ar")]
    [InlineData("en", "en")]
    [InlineData("fr", "en")]
    [InlineData("", "en")]
    [InlineData(null, "en")]
    public void Normalize_only_accepts_arabic_and_defaults_to_english(string? input, string expected) =>
        Assert.Equal(expected, Localizer.Normalize(input));

    [Fact]
    public void Pick_uses_arabic_when_requested_and_available() =>
        Assert.Equal("مخبز", Localizer.Pick("Bakery", "مخبز", "ar"));

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Pick_falls_back_to_english_when_arabic_is_missing(string? arabic) =>
        Assert.Equal("Bakery", Localizer.Pick("Bakery", arabic, "ar"));

    [Fact]
    public void Pick_uses_english_for_english_requests_even_when_arabic_exists() =>
        Assert.Equal("Bakery", Localizer.Pick("Bakery", "مخبز", "en"));

    [Fact]
    public void PickOptional_keeps_null_when_both_are_missing() =>
        Assert.Null(Localizer.PickOptional(null, null, "ar"));
}

public class WhatsAppLinkTests
{
    [Fact]
    public void Build_keeps_only_digits_and_encodes_the_message()
    {
        var link = WhatsAppLink.Build("+971 50 000 0001", "Hello & welcome");

        Assert.Equal("https://wa.me/971500000001?text=Hello%20%26%20welcome", link);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("abc")]
    [InlineData("1234567")]            // too short
    [InlineData("1234567890123456")]   // too long
    public void Build_returns_null_for_unusable_numbers(string? number) =>
        Assert.Null(WhatsAppLink.Build(number, "Hello"));
}

public class SearchPatternTests
{
    [Fact]
    public void Contains_wraps_the_text_in_wildcards() =>
        Assert.Equal("%candle%", SearchPattern.Contains("  candle "));

    [Fact]
    public void Contains_escapes_wildcards_and_backslashes() =>
        Assert.Equal("%100\\%\\_\\\\%", SearchPattern.Contains("100%_\\"));

    [Fact]
    public void Contains_limits_the_length()
    {
        var pattern = SearchPattern.Contains(new string('a', 500));

        Assert.Equal(SearchPattern.MaxLength + 2, pattern.Length);
    }
}

public class ContactClickSourceTests
{
    [Theory]
    [InlineData(null, "web")]
    [InlineData("", "web")]
    [InlineData("!!!", "web")]
    [InlineData("profile", "profile")]
    [InlineData(" product-card ", "product-card")]
    [InlineData("<script>x</script>", "scriptxscript")]
    public void CleanSource_keeps_only_safe_characters(string? input, string expected) =>
        Assert.Equal(expected, ContactClickEndpoints.CleanSource(input));

    [Fact]
    public void CleanSource_limits_the_length() =>
        Assert.Equal(50, ContactClickEndpoints.CleanSource(new string('a', 200)).Length);
}

public class InstagramLinkTests
{
    [Theory]
    [InlineData("bouquet.scentique.candles", "bouquet.scentique.candles")]
    [InlineData("@bouquet.scentique.candles", "bouquet.scentique.candles")]
    [InlineData("  @Some_Name1  ", "Some_Name1")]
    [InlineData("https://www.instagram.com/bouquet.scentique.candles?cnvx=abc123", "bouquet.scentique.candles")]
    [InlineData("https://instagram.com/bouquet.scentique.candles/", "bouquet.scentique.candles")]
    public void NormalizeHandle_accepts_handles_and_profile_links(string input, string expected) =>
        Assert.Equal(expected, InstagramLink.NormalizeHandle(input));

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("has space")]
    [InlineData("bad/slash")]
    [InlineData("name?x=1")]
    [InlineData("https://evil.example.com/bouquet")]
    [InlineData("https://notinstagram.com/name")]
    [InlineData("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa")] // 31 characters
    public void NormalizeHandle_rejects_invalid_input(string? input) =>
        Assert.Null(InstagramLink.NormalizeHandle(input));

    [Fact]
    public void BuildMessageUrl_opens_a_direct_chat() =>
        Assert.Equal("https://ig.me/m/bouquet.scentique.candles", InstagramLink.BuildMessageUrl("@bouquet.scentique.candles"));

    [Fact]
    public void BuildMessageUrl_rejects_an_invalid_handle() =>
        Assert.Null(InstagramLink.BuildMessageUrl("not valid!"));

    [Fact]
    public void BuildProfileUrl_returns_the_public_profile_link() =>
        Assert.Equal(
            "https://www.instagram.com/bouquet.scentique.candles/",
            InstagramLink.BuildProfileUrl("@bouquet.scentique.candles"));
}

public class ContactMessageTests
{
    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void BuildMessage_is_just_the_greeting_without_a_product(string? product) =>
        Assert.Equal("Hello, I found your business on Al Dhafra Connect.", ContactClickEndpoints.BuildMessage(product));

    [Fact]
    public void BuildMessage_names_the_product_when_one_is_chosen() =>
        Assert.Equal(
            "Hello, I found your business on Al Dhafra Connect. I am asking about: Nail Henna Cones",
            ContactClickEndpoints.BuildMessage("  Nail Henna Cones "));

    [Fact]
    public void BuildMessage_adds_the_product_link()
    {
        var message = ContactClickEndpoints.BuildMessage("Nail Henna Cones", "https://api.example/api/share/product/7");

        Assert.StartsWith("Hello, I found your business on Al Dhafra Connect. I am asking about: Nail Henna Cones", message);
        Assert.EndsWith("https://api.example/api/share/product/7", message);
    }

    [Fact]
    public void Share_page_describes_the_product_and_escapes_text()
    {
        var html = AlDhafraConnect.Api.Features.Share.ProductShareEndpoints.BuildPage(
            "Cone <b>&</b>", "Hand made", "Sona Art", "https://res.cloudinary.com/x/f_jpg,q_auto,w_800/a.jpg", "https://site.example/businesses/sonart");

        Assert.Contains("og:image\" content=\"https://res.cloudinary.com/x/f_jpg,q_auto,w_800/a.jpg", html);
        Assert.Contains("Cone &lt;b&gt;&amp;&lt;/b&gt;", html);
        Assert.DoesNotContain("<b>", html);
        Assert.Contains("url=https://site.example/businesses/sonart", html);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("http://insecure.example/a.jpg")]
    [InlineData("javascript:alert(1)")]
    [InlineData("not a link")]
    public void PreviewImage_ignores_anything_but_a_web_link(string? url) =>
        Assert.Null(ContactClickEndpoints.PreviewImage(url));

    [Fact]
    public void A_product_message_survives_in_the_whatsapp_link()
    {
        var target = ContactResolver.Resolve("971500000001", null, ContactClickEndpoints.BuildMessage("Rose & Oud"));

        Assert.NotNull(target);
        Assert.Contains("asking%20about%3A%20Rose%20%26%20Oud", target!.Url);
    }
}

public class ContactResolverTests
{
    [Fact]
    public void Resolve_prefers_whatsapp_when_the_number_is_usable()
    {
        var target = ContactResolver.Resolve("971500000001", "some.handle", "Hello");

        Assert.NotNull(target);
        Assert.Equal("whatsapp", target!.Channel);
        Assert.StartsWith("https://wa.me/971500000001", target.Url);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("12")]
    public void Resolve_falls_back_to_instagram_without_a_usable_number(string? number)
    {
        var target = ContactResolver.Resolve(number, "bouquet.scentique.candles", "Hello");

        Assert.NotNull(target);
        Assert.Equal("instagram", target!.Channel);
        Assert.Equal("https://ig.me/m/bouquet.scentique.candles", target.Url);
    }

    [Fact]
    public void Resolve_returns_null_when_there_is_no_usable_contact() =>
        Assert.Null(ContactResolver.Resolve(null, "not valid!", "Hello"));
}

public class CloudinaryUploaderTests
{
    [Fact]
    public void Sign_matches_the_example_in_the_Cloudinary_documentation()
    {
        var parameters = new SortedDictionary<string, string>
        {
            ["eager"] = "w_400,h_300,c_pad|w_260,h_200,c_crop",
            ["public_id"] = "sample_image",
            ["timestamp"] = "1315060510",
        };

        Assert.Equal("bfd09f95f331f558cbd1320e67aa8d488770583e", CloudinaryUploader.Sign(parameters, "abcd"));
    }

    [Fact]
    public void WithTransformation_adds_the_delivery_settings_after_upload()
    {
        var url = "https://res.cloudinary.com/demo/image/upload/v123/aldhafra-connect/x/photo.jpg";

        Assert.Equal(
            "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_1200/v123/aldhafra-connect/x/photo.jpg",
            CloudinaryUploader.WithTransformation(url));
    }

    [Fact]
    public void WithTransformation_leaves_other_addresses_alone() =>
        Assert.Equal("https://example.com/a.jpg", CloudinaryUploader.WithTransformation("https://example.com/a.jpg"));
}
