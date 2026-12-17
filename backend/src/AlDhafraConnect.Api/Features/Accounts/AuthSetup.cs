using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

namespace AlDhafraConnect.Api.Features.Accounts;

/// <summary>
/// Sign-in is handled by Amazon Cognito. The website sends the signed ID token it received from Cognito,
/// and this class makes the API check that token: who signed it, which app it was issued for and that it is
/// still valid. When no Cognito settings are configured, none of this is switched on and the account
/// endpoints do not exist, so the public site behaves exactly as before.
/// </summary>
public static class AuthSetup
{
    public const string AdminRole = "Admin";
    public const string VerifiedPolicy = "VerifiedEmail";
    public const string AdminPolicy = "Admin";

    public sealed record Settings(string Authority, string ClientId);

    /// <summary>Reads Auth:Authority and Auth:ClientId. Returns null when sign-in is not configured.</summary>
    public static Settings? Read(IConfiguration configuration)
    {
        var authority = configuration["Auth:Authority"]?.Trim().TrimEnd('/');
        var clientId = configuration["Auth:ClientId"]?.Trim();
        if (string.IsNullOrEmpty(authority) || string.IsNullOrEmpty(clientId))
        {
            return null;
        }

        return new Settings(authority, clientId);
    }

    public static void AddCognitoAuth(this IServiceCollection services, Settings settings)
    {
        services
            .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.Authority = settings.Authority;
                options.MapInboundClaims = false;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = settings.Authority,
                    ValidateAudience = true,
                    ValidAudience = settings.ClientId,
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.FromMinutes(1),
                    RoleClaimType = "cognito:groups",
                    NameClaimType = "email",
                };
                options.Events = new JwtBearerEvents
                {
                    // Only ID tokens are accepted: they carry the verified email the owner link depends on.
                    OnTokenValidated = context =>
                    {
                        if (context.Principal?.FindFirstValue("token_use") != "id")
                        {
                            context.Fail("Only ID tokens are accepted.");
                        }

                        return Task.CompletedTask;
                    },
                };
            });

        services.AddAuthorizationBuilder()
            .AddPolicy(VerifiedPolicy, policy => policy
                .RequireAuthenticatedUser()
                .RequireAssertion(context => HasVerifiedEmail(context.User)))
            .AddPolicy(AdminPolicy, policy => policy
                .RequireAuthenticatedUser()
                .RequireAssertion(context => HasVerifiedEmail(context.User))
                .RequireRole(AdminRole));
    }

    /// <summary>The person's email in lower case, only if Cognito has verified it.</summary>
    public static string? VerifiedEmail(ClaimsPrincipal user)
    {
        if (!HasVerifiedEmail(user))
        {
            return null;
        }

        return user.FindFirstValue("email")?.Trim().ToLowerInvariant();
    }

    public static bool HasVerifiedEmail(ClaimsPrincipal user)
    {
        var email = user.FindFirstValue("email");
        var verified = user.FindFirstValue("email_verified");
        return !string.IsNullOrWhiteSpace(email)
            && string.Equals(verified, "true", StringComparison.OrdinalIgnoreCase);
    }
}
