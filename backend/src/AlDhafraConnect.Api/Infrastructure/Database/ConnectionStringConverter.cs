using Npgsql;

namespace AlDhafraConnect.Api.Infrastructure.Database;

/// <summary>
/// Neon gives connection strings as URLs (postgresql://user:password@host/db?sslmode=require).
/// Npgsql expects key/value strings, so this converts the URL form. Strings that are
/// already key/value are returned unchanged.
/// </summary>
public static class ConnectionStringConverter
{
    public static string ToNpgsql(string connectionString)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);

        var value = connectionString.Trim();
        var isUrl = value.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase)
                    || value.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase);
        if (!isUrl)
        {
            return value;
        }

        var uri = new Uri(value);
        var userInfo = uri.UserInfo.Split(':', 2);

        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.Port > 0 ? uri.Port : 5432,
            Database = Uri.UnescapeDataString(uri.AbsolutePath.TrimStart('/')),
            Username = Uri.UnescapeDataString(userInfo[0]),
            Password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : null,
            SslMode = SslMode.Require,
            MaxPoolSize = 10,
        };

        foreach (var pair in uri.Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            var parts = pair.Split('=', 2);
            var key = parts[0].ToLowerInvariant();
            var val = parts.Length > 1 ? Uri.UnescapeDataString(parts[1]).ToLowerInvariant() : "";

            switch (key)
            {
                case "sslmode":
                    builder.SslMode = val switch
                    {
                        "disable" => SslMode.Disable,
                        "allow" => SslMode.Allow,
                        "prefer" => SslMode.Prefer,
                        "verify-ca" => SslMode.VerifyCA,
                        "verify-full" => SslMode.VerifyFull,
                        _ => SslMode.Require,
                    };
                    break;

                case "channel_binding":
                    builder.ChannelBinding = val switch
                    {
                        "disable" => ChannelBinding.Disable,
                        "prefer" => ChannelBinding.Prefer,
                        "require" => ChannelBinding.Require,
                        _ => builder.ChannelBinding,
                    };
                    break;
            }
        }

        return builder.ConnectionString;
    }
}
