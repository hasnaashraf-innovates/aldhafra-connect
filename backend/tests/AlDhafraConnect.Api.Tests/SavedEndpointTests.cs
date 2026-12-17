using System.Net;
using System.Net.Http.Json;
using AlDhafraConnect.Api.Data;
using AlDhafraConnect.Api.Data.Entities;
using AlDhafraConnect.Api.Features.Accounts;
using Microsoft.Extensions.DependencyInjection;

namespace AlDhafraConnect.Api.Tests;

public class SavedEndpointTests : IClassFixture<AccountApiFactory>
{
    private readonly AccountApiFactory _factory;

    public SavedEndpointTests(AccountApiFactory factory) => _factory = factory;

    private async Task<(int ProductId, int OtherProductId)> SeedAsync()
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var shop = new Business { Slug = "saved-shop", NameEn = "Saved Shop", DescriptionEn = "x", CategoryId = 1, AreaId = 1, IsPublished = true };
        var hidden = new Business { Slug = "hidden-shop", NameEn = "Hidden Shop", DescriptionEn = "x", CategoryId = 1, AreaId = 1, IsPublished = false };
        shop.Products.Add(new Product { NameEn = "Cake", DescriptionEn = "x" });
        hidden.Products.Add(new Product { NameEn = "Secret", DescriptionEn = "x" });
        db.Businesses.AddRange(shop, hidden);
        await db.SaveChangesAsync();
        return (shop.Products.Single().Id, hidden.Products.Single().Id);
    }

    private static HttpRequestMessage Request(HttpMethod method, string? email, object? body = null)
    {
        var request = new HttpRequestMessage(method, "/api/me/saved");
        if (email is not null) request.Headers.Add("X-Test-Email", email);
        if (body is not null) request.Content = JsonContent.Create(body);
        return request;
    }

    [Fact]
    public async Task Saved_list_needs_a_signed_in_visitor()
    {
        var client = _factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.SendAsync(Request(HttpMethod.Get, null))).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.SendAsync(Request(HttpMethod.Put, null, new SavedRequest([], [])))).StatusCode);
    }

    [Fact]
    public async Task A_saved_list_is_stored_per_visitor_and_unknown_items_are_dropped()
    {
        var (productId, hiddenProductId) = await SeedAsync();
        var client = _factory.CreateClient();

        var put = await client.SendAsync(Request(HttpMethod.Put, "one@example.com", new SavedRequest(
            ["saved-shop", "saved-shop", "hidden-shop", "does-not-exist", "Not A Slug!"],
            [
                new SavedProductRef("saved-shop", productId),
                new SavedProductRef("saved-shop", hiddenProductId),   // belongs to another business
                new SavedProductRef("hidden-shop", hiddenProductId),  // business is not published
                new SavedProductRef("saved-shop", 999999),            // does not exist
            ])));
        Assert.Equal(HttpStatusCode.OK, put.StatusCode);

        var mine = await (await client.SendAsync(Request(HttpMethod.Get, "ONE@example.com"))).Content.ReadFromJsonAsync<SavedState>();
        Assert.Equal(["saved-shop"], mine!.Businesses);
        Assert.Equal([new SavedProductRef("saved-shop", productId)], mine.Products);

        var theirs = await (await client.SendAsync(Request(HttpMethod.Get, "two@example.com"))).Content.ReadFromJsonAsync<SavedState>();
        Assert.Empty(theirs!.Businesses);
        Assert.Empty(theirs.Products);
    }

    [Fact]
    public async Task Putting_again_replaces_the_list_and_delete_clears_it()
    {
        var (productId, _) = await SeedAsync();
        var client = _factory.CreateClient();
        const string me = "replace@example.com";

        await client.SendAsync(Request(HttpMethod.Put, me, new SavedRequest(["saved-shop"], [new SavedProductRef("saved-shop", productId)])));
        await client.SendAsync(Request(HttpMethod.Put, me, new SavedRequest([], [new SavedProductRef("saved-shop", productId)])));

        var after = await (await client.SendAsync(Request(HttpMethod.Get, me))).Content.ReadFromJsonAsync<SavedState>();
        Assert.Empty(after!.Businesses);
        Assert.Single(after.Products);

        Assert.Equal(HttpStatusCode.NoContent, (await client.SendAsync(Request(HttpMethod.Delete, me))).StatusCode);
        var cleared = await (await client.SendAsync(Request(HttpMethod.Get, me))).Content.ReadFromJsonAsync<SavedState>();
        Assert.Empty(cleared!.Businesses);
        Assert.Empty(cleared.Products);
    }

    [Fact]
    public async Task Too_many_items_are_refused()
    {
        var tooMany = Enumerable.Range(0, SavedEndpoints.MaxBusinesses + 1).Select(i => $"shop-{i}").ToList();
        var response = await _factory.CreateClient().SendAsync(
            Request(HttpMethod.Put, "many@example.com", new SavedRequest(tooMany, [])));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
