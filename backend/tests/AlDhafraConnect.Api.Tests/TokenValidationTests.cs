using System.Net;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using AlDhafraConnect.Api.Data;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace AlDhafraConnect.Api.Tests;

/// <summary>
/// Uses the real token checks (no stand-in): tokens are signed with a test key that the API is told to trust,
/// so a token that is expired, meant for another app, from another issuer, of the wrong type or signed with
/// another key must be refused.
/// </summary>
public sealed class SignedTokenFactory : WebApplicationFactory<Program>
{
    public const string Issuer = "https://cognito-idp.example.test/test-pool";
    public const string ClientId = "test-client";

    public RsaSecurityKey TrustedKey { get; } = new(RSA.Create(2048)) { KeyId = "trusted" };

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("Auth:Authority", Issuer);
        builder.UseSetting("Auth:ClientId", ClientId);
        builder.UseSetting("ConnectionStrings:Default", "Host=unused;Database=unused");

        builder.ConfigureServices(services =>
        {
            services.RemoveAll<DbContextOptions<AppDbContext>>();
            services.RemoveAll<IDbContextOptionsConfiguration<AppDbContext>>();
            var database = Guid.NewGuid().ToString();
            services.AddDbContext<AppDbContext>(o => o.UseInMemoryDatabase(database));

            // Trust the test key instead of downloading Cognito's public keys.
            services.PostConfigure<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme, options =>
            {
                var configuration = new OpenIdConnectConfiguration { Issuer = Issuer };
                configuration.SigningKeys.Add(TrustedKey);
                options.Configuration = configuration;
                options.ConfigurationManager = new StaticConfigurationManager<OpenIdConnectConfiguration>(configuration);
            });
        });
    }

    public string Token(
        string? email = "person@example.com",
        object? emailVerified = null,
        string issuer = Issuer,
        string audience = ClientId,
        string tokenUse = "id",
        string[]? groups = null,
        TimeSpan? lifetime = null,
        SecurityKey? key = null)
    {
        var claims = new Dictionary<string, object>
        {
            ["token_use"] = tokenUse,
            ["sub"] = Guid.NewGuid().ToString(),
        };
        if (email is not null) claims["email"] = email;
        claims["email_verified"] = emailVerified ?? true;
        if (groups is not null) claims["cognito:groups"] = groups;

        var life = lifetime ?? TimeSpan.FromMinutes(30);
        var now = DateTime.UtcNow;
        var descriptor = new SecurityTokenDescriptor
        {
            Issuer = issuer,
            Audience = audience,
            Claims = claims,
            IssuedAt = now.AddMinutes(-60),
            NotBefore = now.AddMinutes(-60),
            Expires = now.Add(life),
            SigningCredentials = new SigningCredentials(key ?? TrustedKey, SecurityAlgorithms.RsaSha256),
        };
        return new JsonWebTokenHandler().CreateToken(descriptor);
    }
}

public class TokenValidationTests : IClassFixture<SignedTokenFactory>
{
    private readonly SignedTokenFactory _factory;

    public TokenValidationTests(SignedTokenFactory factory) => _factory = factory;

    private async Task<HttpStatusCode> Get(string url, string? token)
    {
        var client = _factory.CreateClient();
        var request = new HttpRequestMessage(HttpMethod.Get, url);
        if (token is not null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return (await client.SendAsync(request)).StatusCode;
    }

    [Fact]
    public async Task A_valid_id_token_is_accepted() =>
        Assert.Equal(HttpStatusCode.OK, await Get("/api/me", _factory.Token()));

    [Fact]
    public async Task No_token_is_refused() =>
        Assert.Equal(HttpStatusCode.Unauthorized, await Get("/api/me", null));

    [Fact]
    public async Task A_token_for_another_app_is_refused() =>
        Assert.Equal(HttpStatusCode.Unauthorized, await Get("/api/me", _factory.Token(audience: "someone-elses-app")));

    [Fact]
    public async Task A_token_from_another_issuer_is_refused() =>
        Assert.Equal(HttpStatusCode.Unauthorized, await Get("/api/me", _factory.Token(issuer: "https://evil.example.test/pool")));

    [Fact]
    public async Task An_expired_token_is_refused() =>
        Assert.Equal(HttpStatusCode.Unauthorized, await Get("/api/me", _factory.Token(lifetime: TimeSpan.FromMinutes(-10))));

    [Fact]
    public async Task An_access_token_is_refused_because_only_id_tokens_are_used() =>
        Assert.Equal(HttpStatusCode.Unauthorized, await Get("/api/me", _factory.Token(tokenUse: "access")));

    [Fact]
    public async Task A_token_signed_with_another_key_is_refused()
    {
        var forged = new RsaSecurityKey(RSA.Create(2048)) { KeyId = "forged" };
        Assert.Equal(HttpStatusCode.Unauthorized, await Get("/api/me", _factory.Token(key: forged)));
    }

    [Fact]
    public async Task An_unverified_email_is_refused() =>
        Assert.Equal(HttpStatusCode.Forbidden, await Get("/api/me", _factory.Token(emailVerified: false)));

    [Fact]
    public async Task Admin_group_from_the_token_opens_admin_endpoints_and_others_do_not()
    {
        Assert.Equal(HttpStatusCode.OK, await Get("/api/admin/businesses", _factory.Token(groups: ["Admin"])));
        Assert.Equal(HttpStatusCode.Forbidden, await Get("/api/admin/businesses", _factory.Token(groups: ["Visitors"])));
        Assert.Equal(HttpStatusCode.Forbidden, await Get("/api/admin/businesses", _factory.Token()));
    }
}
