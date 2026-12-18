using System.Net;
using System.Net.Http.Json;
using AlDhafraConnect.Api.Data;
using AlDhafraConnect.Api.Data.Entities;
using AlDhafraConnect.Api.Features.Accounts;
using AlDhafraConnect.Api.Features.Feedback;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace AlDhafraConnect.Api.Tests;

public class FeedbackEndpointTests : IClassFixture<AccountApiFactory>
{
    private readonly AccountApiFactory _factory;

    public FeedbackEndpointTests(AccountApiFactory factory) => _factory = factory;

    private sealed record Seeded(int ProductA, int ProductB, int HiddenProduct, int BusinessA, int BusinessB);

    private async Task<Seeded> SeedAsync()
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var tag = Guid.NewGuid().ToString("N")[..8];

        var a = new Business { Slug = $"a-{tag}", NameEn = $"Shop A {tag}", DescriptionEn = "x", CategoryId = 1, AreaId = 1, IsPublished = true };
        var b = new Business { Slug = $"b-{tag}", NameEn = $"Shop B {tag}", DescriptionEn = "x", CategoryId = 1, AreaId = 1, IsPublished = true };
        var hidden = new Business { Slug = $"h-{tag}", NameEn = $"Hidden {tag}", DescriptionEn = "x", CategoryId = 1, AreaId = 1, IsPublished = false };
        a.Products.Add(new Product { NameEn = "Cake", DescriptionEn = "x" });
        b.Products.Add(new Product { NameEn = "Candle", DescriptionEn = "x" });
        hidden.Products.Add(new Product { NameEn = "Secret", DescriptionEn = "x" });
        db.Businesses.AddRange(a, b, hidden);
        await db.SaveChangesAsync();
        return new Seeded(a.Products.Single().Id, b.Products.Single().Id, hidden.Products.Single().Id, a.Id, b.Id);
    }

    private static HttpRequestMessage Req(HttpMethod method, string url, string? email = null, bool admin = false, object? body = null)
    {
        var request = new HttpRequestMessage(method, url);
        if (email is not null) request.Headers.Add("X-Test-Email", email);
        if (admin) request.Headers.Add("X-Test-Admin", "1");
        if (body is not null) request.Content = JsonContent.Create(body);
        return request;
    }

    private Task<HttpResponseMessage> Send(HttpMethod m, string url, string? email = null, bool admin = false, object? body = null) =>
        _factory.CreateClient().SendAsync(Req(m, url, email, admin, body));

    [Fact]
    public async Task Voting_and_reviewing_need_a_signed_in_visitor()
    {
        var s = await SeedAsync();
        Assert.Equal(HttpStatusCode.Unauthorized, (await Send(HttpMethod.Put, $"/api/me/products/{s.ProductA}/vote", body: new VoteRequest(1))).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Send(HttpMethod.Put, $"/api/me/products/{s.ProductA}/review", body: new ReviewRequest(5, "ok", "Sam"))).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Send(HttpMethod.Get, "/api/owner/feedback")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Send(HttpMethod.Delete, "/api/admin/reviews/1")).StatusCode);
    }

    [Fact]
    public async Task One_vote_per_person_can_be_changed_and_removed_and_only_likes_are_public()
    {
        var s = await SeedAsync();
        var url = $"/api/me/products/{s.ProductA}/vote";

        Assert.Equal(HttpStatusCode.OK, (await Send(HttpMethod.Put, url, "x@example.com", body: new VoteRequest(1))).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Send(HttpMethod.Put, url, "x@example.com", body: new VoteRequest(1))).StatusCode);
        await Send(HttpMethod.Put, url, "y@example.com", body: new VoteRequest(1));
        await Send(HttpMethod.Put, url, "z@example.com", body: new VoteRequest(-1));

        var view = await (await Send(HttpMethod.Get, $"/api/products/{s.ProductA}/feedback")).Content.ReadFromJsonAsync<FeedbackView>();
        Assert.Equal(2, view!.Likes);

        // The public body carries no dislike figure at all.
        var raw = await (await Send(HttpMethod.Get, $"/api/products/{s.ProductA}/feedback")).Content.ReadAsStringAsync();
        Assert.DoesNotContain("dislike", raw, StringComparison.OrdinalIgnoreCase);

        // Changing a like to a dislike and removing another vote.
        await Send(HttpMethod.Put, url, "x@example.com", body: new VoteRequest(-1));
        await Send(HttpMethod.Put, url, "y@example.com", body: new VoteRequest(0));
        view = await (await Send(HttpMethod.Get, $"/api/products/{s.ProductA}/feedback")).Content.ReadFromJsonAsync<FeedbackView>();
        Assert.Equal(0, view!.Likes);

        var mine = await (await Send(HttpMethod.Get, $"/api/me/products/{s.ProductA}/feedback", "x@example.com")).Content.ReadFromJsonAsync<MyFeedback>();
        Assert.Equal(-1, mine!.Vote);
    }

    [Fact]
    public async Task My_feedback_includes_the_id_of_my_own_review_so_the_page_can_mark_it()
    {
        var s = await SeedAsync();
        var url = $"/api/me/products/{s.ProductA}/review";
        await Send(HttpMethod.Put, url, "other@example.com", body: new ReviewRequest(1, "no", "Lee"));
        await Send(HttpMethod.Put, url, "me@example.com", body: new ReviewRequest(5, "yes", "Sam"));

        var mine = await (await Send(HttpMethod.Get, $"/api/me/products/{s.ProductA}/feedback", "me@example.com")).Content.ReadFromJsonAsync<MyFeedback>();
        var view = await (await Send(HttpMethod.Get, $"/api/products/{s.ProductA}/feedback")).Content.ReadFromJsonAsync<FeedbackView>();
        Assert.Equal(view!.Reviews.Single(r => r.Name == "Sam").Id, mine!.Review!.Id);
    }

    [Fact]
    public async Task Bad_votes_and_unknown_or_unpublished_products_are_refused()
    {
        var s = await SeedAsync();
        Assert.Equal(HttpStatusCode.BadRequest, (await Send(HttpMethod.Put, $"/api/me/products/{s.ProductA}/vote", "x@example.com", body: new VoteRequest(5))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Send(HttpMethod.Put, $"/api/me/products/{s.HiddenProduct}/vote", "x@example.com", body: new VoteRequest(1))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Send(HttpMethod.Put, "/api/me/products/999999/vote", "x@example.com", body: new VoteRequest(1))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Send(HttpMethod.Get, $"/api/products/{s.HiddenProduct}/feedback")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Send(HttpMethod.Put, $"/api/me/products/{s.HiddenProduct}/review", "x@example.com", body: new ReviewRequest(5, "hi", "Sam"))).StatusCode);
    }

    [Fact]
    public async Task The_suggested_name_comes_only_from_my_own_earlier_reviews()
    {
        var s = await SeedAsync();

        // A brand new account has no earlier review, so nothing is suggested.
        var fresh = await (await Send(HttpMethod.Get, $"/api/me/products/{s.ProductB}/feedback", "fresh@example.com")).Content.ReadFromJsonAsync<MyFeedback>();
        Assert.Null(fresh!.SuggestedName);

        // After reviewing one product, another product's form is pre-filled with that name.
        await Send(HttpMethod.Put, $"/api/me/products/{s.ProductA}/review", "sam@example.com", body: new ReviewRequest(5, "nice", "Sam"));
        var other = await (await Send(HttpMethod.Get, $"/api/me/products/{s.ProductB}/feedback", "sam@example.com")).Content.ReadFromJsonAsync<MyFeedback>();
        Assert.Equal("Sam", other!.SuggestedName);
        Assert.Null(other.Review);

        // Someone else on the same product does not get Sam's name.
        var stranger = await (await Send(HttpMethod.Get, $"/api/me/products/{s.ProductB}/feedback", "lee@example.com")).Content.ReadFromJsonAsync<MyFeedback>();
        Assert.Null(stranger!.SuggestedName);
    }

    [Fact]
    public async Task A_review_is_published_straight_away_without_showing_the_email()
    {
        var s = await SeedAsync();
        var put = await Send(HttpMethod.Put, $"/api/me/products/{s.ProductA}/review", "Reviewer@Example.com",
            body: new ReviewRequest(4, "  Lovely   cake  ", "  Sam   K  "));
        Assert.Equal(HttpStatusCode.OK, put.StatusCode);

        var response = await Send(HttpMethod.Get, $"/api/products/{s.ProductA}/feedback");
        var raw = await response.Content.ReadAsStringAsync();
        Assert.DoesNotContain("example.com", raw, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("email", raw, StringComparison.OrdinalIgnoreCase);

        var view = (await Send(HttpMethod.Get, $"/api/products/{s.ProductA}/feedback")).Content.ReadFromJsonAsync<FeedbackView>().Result!;
        var review = Assert.Single(view.Reviews);
        Assert.Equal("Sam K", review.Name);
        Assert.Equal("Lovely   cake", review.Comment);
        Assert.Equal(4, review.Stars);
        Assert.Equal(4.0, view.AverageStars);
    }

    [Fact]
    public async Task Writing_again_replaces_the_review_and_each_person_has_only_one()
    {
        var s = await SeedAsync();
        var url = $"/api/me/products/{s.ProductA}/review";
        await Send(HttpMethod.Put, url, "x@example.com", body: new ReviewRequest(2, "meh", "Sam"));
        await Send(HttpMethod.Put, url, "x@example.com", body: new ReviewRequest(5, "great", "Sam"));
        await Send(HttpMethod.Put, url, "y@example.com", body: new ReviewRequest(3, null, "Lee"));

        var view = await (await Send(HttpMethod.Get, $"/api/products/{s.ProductA}/feedback")).Content.ReadFromJsonAsync<FeedbackView>();
        Assert.Equal(2, view!.ReviewCount);
        Assert.Equal(4.0, view.AverageStars);
        Assert.Contains(view.Reviews, r => r.Name == "Sam" && r.Stars == 5 && r.Comment == "great");
        Assert.Contains(view.Reviews, r => r.Name == "Lee" && r.Comment is null);
    }

    [Theory]
    [InlineData(0, "ok", "Sam")]
    [InlineData(6, "ok", "Sam")]
    [InlineData(5, "ok", "")]
    [InlineData(5, "ok", "S")]
    [InlineData(5, "ok", null)]
    public async Task Invalid_reviews_are_refused(int stars, string? comment, string? name)
    {
        var s = await SeedAsync();
        var response = await Send(HttpMethod.Put, $"/api/me/products/{s.ProductA}/review", "x@example.com",
            body: new ReviewRequest(stars, comment, name));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Too_long_names_and_comments_are_refused()
    {
        var s = await SeedAsync();
        var url = $"/api/me/products/{s.ProductA}/review";
        Assert.Equal(HttpStatusCode.BadRequest, (await Send(HttpMethod.Put, url, "x@example.com",
            body: new ReviewRequest(5, "ok", new string('n', FeedbackEndpoints.MaxNameLength + 1)))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Send(HttpMethod.Put, url, "x@example.com",
            body: new ReviewRequest(5, new string('c', FeedbackEndpoints.MaxCommentLength + 1), "Sam"))).StatusCode);
    }

    [Fact]
    public async Task Reviewers_delete_only_their_own_review_and_the_admin_can_delete_any()
    {
        var s = await SeedAsync();
        var url = $"/api/me/products/{s.ProductA}/review";
        await Send(HttpMethod.Put, url, "x@example.com", body: new ReviewRequest(5, "mine", "Sam"));
        await Send(HttpMethod.Put, url, "y@example.com", body: new ReviewRequest(1, "other", "Lee"));

        // Someone with no review of their own has nothing to delete.
        Assert.Equal(HttpStatusCode.NotFound, (await Send(HttpMethod.Delete, url, "nobody@example.com")).StatusCode);

        Assert.Equal(HttpStatusCode.NoContent, (await Send(HttpMethod.Delete, url, "x@example.com")).StatusCode);
        var view = await (await Send(HttpMethod.Get, $"/api/products/{s.ProductA}/feedback")).Content.ReadFromJsonAsync<FeedbackView>();
        var remaining = Assert.Single(view!.Reviews);
        Assert.Equal("Lee", remaining.Name);

        // A normal visitor cannot use the admin delete; the admin can.
        Assert.Equal(HttpStatusCode.Forbidden, (await Send(HttpMethod.Delete, $"/api/admin/reviews/{remaining.Id}", "x@example.com")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await Send(HttpMethod.Delete, $"/api/admin/reviews/{remaining.Id}", "boss@example.com", admin: true)).StatusCode);
        view = await (await Send(HttpMethod.Get, $"/api/products/{s.ProductA}/feedback")).Content.ReadFromJsonAsync<FeedbackView>();
        Assert.Empty(view!.Reviews);
    }

    [Fact]
    public async Task Dislike_counts_reach_only_the_owner_of_that_business_and_the_admin()
    {
        var s = await SeedAsync();
        await Send(HttpMethod.Put, $"/api/me/products/{s.ProductA}/vote", "v1@example.com", body: new VoteRequest(-1));
        await Send(HttpMethod.Put, $"/api/me/products/{s.ProductA}/vote", "v2@example.com", body: new VoteRequest(1));
        await Send(HttpMethod.Put, $"/api/me/products/{s.ProductB}/vote", "v1@example.com", body: new VoteRequest(-1));

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.BusinessOwners.Add(new BusinessOwner { Email = "owner-a@example.com", BusinessId = s.BusinessA });
            await db.SaveChangesAsync();
        }

        // A plain visitor has no business and is refused.
        Assert.Equal(HttpStatusCode.Forbidden, (await Send(HttpMethod.Get, "/api/owner/feedback", "v1@example.com")).StatusCode);

        // The owner sees only their own product, with its dislike count.
        var owner = await (await Send(HttpMethod.Get, "/api/owner/feedback", "owner-a@example.com")).Content.ReadFromJsonAsync<List<ProductFeedbackRow>>();
        var row = Assert.Single(owner!);
        Assert.Equal(s.ProductA, row.ProductId);
        Assert.Equal(1, row.Likes);
        Assert.Equal(1, row.Dislikes);

        // The admin sees every product, including the other business's.
        var all = await (await Send(HttpMethod.Get, "/api/owner/feedback", "boss@example.com", admin: true)).Content.ReadFromJsonAsync<List<ProductFeedbackRow>>();
        Assert.Contains(all!, r => r.ProductId == s.ProductB && r.Dislikes == 1);
        Assert.Contains(all!, r => r.ProductId == s.ProductA);
    }

    [Fact]
    public async Task Most_liked_returns_at_most_three_ordered_by_likes_and_skips_hidden_businesses()
    {
        using var factory = new AccountApiFactory();
        int a, b, c, d, hidden;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var shop = new Business { Slug = "top-shop", NameEn = "Top Shop", DescriptionEn = "x", CategoryId = 1, AreaId = 1, IsPublished = true };
            var secret = new Business { Slug = "top-hidden", NameEn = "Hidden", DescriptionEn = "x", CategoryId = 1, AreaId = 1, IsPublished = false };
            foreach (var name in new[] { "One", "Two", "Three", "Four" }) shop.Products.Add(new Product { NameEn = name, DescriptionEn = "x" });
            secret.Products.Add(new Product { NameEn = "Hidden product", DescriptionEn = "x" });
            db.Businesses.AddRange(shop, secret);
            await db.SaveChangesAsync();
            (a, b, c, d) = (shop.Products[0].Id, shop.Products[1].Id, shop.Products[2].Id, shop.Products[3].Id);
            hidden = secret.Products[0].Id;

            void Likes(int product, int count)
            {
                for (var i = 0; i < count; i++) db.ProductVotes.Add(new ProductVote { Email = $"u{i}@example.com", ProductId = product, Value = 1 });
            }
            Likes(a, 1); Likes(b, 3); Likes(c, 2); Likes(d, 0); Likes(hidden, 9);
            db.ProductVotes.Add(new ProductVote { Email = "dislike@example.com", ProductId = d, Value = -1 });
            await db.SaveChangesAsync();
        }

        var top = await (await factory.CreateClient().GetAsync("/api/stats/top-liked")).Content.ReadFromJsonAsync<List<TopLikedProduct>>();
        Assert.Equal(new[] { b, c, a }, top!.Select(t => t.ProductId).ToArray());
        Assert.Equal(new[] { 3, 2, 1 }, top.Select(t => t.Likes).ToArray());
        Assert.DoesNotContain(top, t => t.ProductId == hidden);
        Assert.DoesNotContain(top, t => t.ProductId == d);
    }

    [Fact]
    public void Text_cleaning_keeps_line_breaks_and_drops_control_characters()
    {
        Assert.Equal("Sam K", FeedbackEndpoints.CleanLine("  Sam    K "));
        Assert.Null(FeedbackEndpoints.CleanLine("Sam\nK"));
        Assert.Null(FeedbackEndpoints.CleanLine("   "));
        Assert.Equal("a\nb", FeedbackEndpoints.CleanComment("  a\r\nb\u0007  "));
        Assert.Null(FeedbackEndpoints.CleanComment("  \n "));
    }

    [Fact]
    public async Task Public_feedback_reads_work_but_account_actions_do_not_exist_when_sign_in_is_off()
    {
        using var off = new AccountApiFactory { SignInConfigured = false };
        var client = off.CreateClient();
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/api/products/1/feedback")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/stats/top-liked")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.PutAsJsonAsync("/api/me/products/1/vote", new VoteRequest(1))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/api/owner/feedback")).StatusCode);
    }
}
