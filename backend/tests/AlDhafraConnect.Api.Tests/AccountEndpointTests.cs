using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using AlDhafraConnect.Api.Data;
using AlDhafraConnect.Api.Data.Entities;
using AlDhafraConnect.Api.Features.Accounts;
using AlDhafraConnect.Api.Features.Stats;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AlDhafraConnect.Api.Tests;

/// <summary>
/// Stands in for Cognito in tests: it builds the signed-in person from request headers, so the real
/// policies (verified email, admin group, owner link) are what the tests exercise.
/// </summary>
public sealed class TestAuthHandler(
    IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
    : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Request.Headers.TryGetValue("X-Test-Email", out var email))
        {
            return Task.FromResult(AuthenticateResult.NoResult());
        }

        var claims = new List<Claim>
        {
            new("email", email.ToString()),
            new("email_verified", Request.Headers.TryGetValue("X-Test-Unverified", out _) ? "false" : "true"),
        };
        if (Request.Headers.TryGetValue("X-Test-Admin", out _))
        {
            claims.Add(new Claim("cognito:groups", AuthSetup.AdminRole));
        }

        var identity = new ClaimsIdentity(claims, "Test", nameType: "email", roleType: "cognito:groups");
        return Task.FromResult(AuthenticateResult.Success(
            new AuthenticationTicket(new ClaimsPrincipal(identity), "Test")));
    }
}

public sealed class AccountApiFactory : WebApplicationFactory<Program>
{
    private readonly string _database = Guid.NewGuid().ToString();
    /// <summary>When false, no Cognito settings are given, as on a host that has not enabled sign-in.</summary>
    public bool SignInConfigured { get; init; } = true;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("Auth:Authority", SignInConfigured ? "https://cognito-idp.example.test/pool" : "");
        builder.UseSetting("Auth:ClientId", SignInConfigured ? "test-client" : "");
        builder.UseSetting("ConnectionStrings:Default", "Host=unused;Database=unused");

        builder.ConfigureServices(services =>
        {
            services.RemoveAll<DbContextOptions<AppDbContext>>();
            services.RemoveAll<IDbContextOptionsConfiguration<AppDbContext>>();
            services.AddDbContext<AppDbContext>(o => o.UseInMemoryDatabase(_database));

            services.AddAuthentication()
                .AddScheme<AuthenticationSchemeOptions, TestAuthHandler>("Test", _ => { });
            services.PostConfigure<AuthenticationOptions>(o =>
            {
                o.DefaultAuthenticateScheme = "Test";
                o.DefaultChallengeScheme = "Test";
            });
        });
    }

    public async Task<(int First, int Second)> SeedTwoBusinessesAsync()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var a = Business("first-shop", "First Shop");
        var b = Business("second-shop", "Second Shop");
        db.Businesses.AddRange(a, b);
        await db.SaveChangesAsync();
        // 3 taps for the first business, 1 for the second.
        db.WhatsAppClicks.AddRange(
            Click(a.Id), Click(a.Id), Click(a.Id), Click(b.Id));
        await db.SaveChangesAsync();
        return (a.Id, b.Id);
    }

    private static Business Business(string slug, string name) => new()
    {
        Slug = slug, NameEn = name, DescriptionEn = "Test business", CategoryId = 1, AreaId = 1,
    };

    private static WhatsAppClick Click(int businessId) => new()
    {
        BusinessId = businessId, Channel = "whatsapp", Source = "liwa-festival", ClickedAt = DateTimeOffset.UtcNow,
    };
}

public class AccountEndpointTests : IClassFixture<AccountApiFactory>
{
    private readonly AccountApiFactory _factory;

    public AccountEndpointTests(AccountApiFactory factory) => _factory = factory;

    private static HttpRequestMessage Request(HttpMethod method, string url, string? email = null,
        bool admin = false, bool unverified = false, object? body = null)
    {
        var request = new HttpRequestMessage(method, url);
        if (email is not null) request.Headers.Add("X-Test-Email", email);
        if (admin) request.Headers.Add("X-Test-Admin", "1");
        if (unverified) request.Headers.Add("X-Test-Unverified", "1");
        if (body is not null) request.Content = JsonContent.Create(body);
        return request;
    }

    [Fact]
    public async Task Me_without_a_token_is_401()
    {
        var response = await _factory.CreateClient().SendAsync(Request(HttpMethod.Get, "/api/me"));
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Me_with_an_unverified_email_is_403()
    {
        var response = await _factory.CreateClient().SendAsync(
            Request(HttpMethod.Get, "/api/me", "someone@example.com", unverified: true));
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task A_verified_visitor_has_no_business_and_no_owner_stats()
    {
        var client = _factory.CreateClient();

        var me = await client.SendAsync(Request(HttpMethod.Get, "/api/me", "visitor@example.com"));
        Assert.Equal(HttpStatusCode.OK, me.StatusCode);
        var body = await me.Content.ReadFromJsonAsync<MeResponse>();
        Assert.Equal("visitor@example.com", body!.Email);
        Assert.False(body.IsAdmin);
        Assert.Null(body.Business);

        var stats = await client.SendAsync(Request(HttpMethod.Get, "/api/owner/stats", "visitor@example.com"));
        Assert.Equal(HttpStatusCode.Forbidden, stats.StatusCode);
    }

    [Fact]
    public async Task A_non_admin_cannot_use_admin_endpoints()
    {
        var client = _factory.CreateClient();
        foreach (var (method, url) in new[]
        {
            (HttpMethod.Get, "/api/admin/businesses"),
            (HttpMethod.Get, "/api/admin/owners"),
            (HttpMethod.Post, "/api/admin/owners"),
            (HttpMethod.Delete, "/api/admin/owners/1"),
        })
        {
            var response = await client.SendAsync(Request(method, url, "visitor@example.com"));
            Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        }
    }

    [Fact]
    public async Task An_owner_sees_only_their_own_business_taps()
    {
        var (first, second) = await _factory.SeedTwoBusinessesAsync();
        var client = _factory.CreateClient();

        var created = await client.SendAsync(Request(HttpMethod.Post, "/api/admin/owners", "admin@example.com",
            admin: true, body: new CreateOwnerRequest("  Owner@Example.com ", first)));
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var link = await created.Content.ReadFromJsonAsync<OwnerLink>();
        Assert.Equal("owner@example.com", link!.Email);

        var me = await client.SendAsync(Request(HttpMethod.Get, "/api/me", "OWNER@example.com"));
        var meBody = await me.Content.ReadFromJsonAsync<MeResponse>();
        Assert.Equal(first, meBody!.Business!.Id);
        Assert.False(meBody.IsAdmin);

        var stats = await client.SendAsync(Request(HttpMethod.Get, "/api/owner/stats", "owner@example.com"));
        Assert.Equal(HttpStatusCode.OK, stats.StatusCode);
        var statsBody = await stats.Content.ReadFromJsonAsync<PilotStats>();
        Assert.Equal(3, statsBody!.TotalContacts);
        Assert.All(statsBody.ByBusiness, b => Assert.Equal("First Shop", b.Name));
    }

    [Fact]
    public async Task Admin_can_list_and_remove_owner_links_and_duplicates_are_refused()
    {
        var (first, _) = await _factory.SeedTwoBusinessesAsync();
        var client = _factory.CreateClient();
        var request = new CreateOwnerRequest("dup@example.com", first);

        var one = await client.SendAsync(Request(HttpMethod.Post, "/api/admin/owners", "a@example.com", admin: true, body: request));
        Assert.Equal(HttpStatusCode.Created, one.StatusCode);
        var again = await client.SendAsync(Request(HttpMethod.Post, "/api/admin/owners", "a@example.com", admin: true, body: request));
        Assert.Equal(HttpStatusCode.Conflict, again.StatusCode);

        var list = await client.SendAsync(Request(HttpMethod.Get, "/api/admin/owners", "a@example.com", admin: true));
        var owners = await list.Content.ReadFromJsonAsync<List<OwnerLink>>();
        var id = owners!.Single(o => o.Email == "dup@example.com").Id;

        var removed = await client.SendAsync(Request(HttpMethod.Delete, $"/api/admin/owners/{id}", "a@example.com", admin: true));
        Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);

        var stats = await client.SendAsync(Request(HttpMethod.Get, "/api/owner/stats", "dup@example.com"));
        Assert.Equal(HttpStatusCode.Forbidden, stats.StatusCode);
    }

    [Theory]
    [InlineData("not-an-email", 1)]
    [InlineData("", 1)]
    [InlineData("a@b.com", 99999)]
    public async Task Creating_an_owner_with_bad_input_is_400(string email, int businessId)
    {
        await _factory.SeedTwoBusinessesAsync();
        var response = await _factory.CreateClient().SendAsync(Request(HttpMethod.Post, "/api/admin/owners",
            "a@example.com", admin: true, body: new CreateOwnerRequest(email, businessId)));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Account_endpoints_do_not_exist_when_sign_in_is_not_configured()
    {
        await using var factory = new AccountApiFactory { SignInConfigured = false };
        var response = await factory.CreateClient().SendAsync(Request(HttpMethod.Get, "/api/me", "a@example.com"));
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Theory]
    [InlineData("  Name@Example.COM ", "name@example.com")]
    [InlineData("a@b.co", "a@b.co")]
    [InlineData("no-at-sign", null)]
    [InlineData("two@@example.com", null)]
    [InlineData("@example.com", null)]
    [InlineData("name@", null)]
    [InlineData("name@nodot", null)]
    [InlineData("na me@example.com", null)]
    [InlineData(null, null)]
    public void NormaliseEmail_accepts_only_plausible_addresses(string? input, string? expected) =>
        Assert.Equal(expected, AccountEndpoints.NormaliseEmail(input));
}
