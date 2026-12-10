using AlDhafraConnect.Api.Infrastructure.Database;
using Npgsql;

namespace AlDhafraConnect.Api.Tests;

public class ConnectionStringConverterTests
{
    // Fake values only: a made-up host and password.
    private const string NeonStyleUrl =
        "postgresql://test_user:p%40ss%2Fword@ep-example-pooler.c-10.eu-central-1.aws.neon.tech/testdb?sslmode=require&channel_binding=require";

    [Fact]
    public void Converts_neon_style_url_to_npgsql_settings()
    {
        var result = new NpgsqlConnectionStringBuilder(ConnectionStringConverter.ToNpgsql(NeonStyleUrl));

        Assert.Equal("ep-example-pooler.c-10.eu-central-1.aws.neon.tech", result.Host);
        Assert.Equal(5432, result.Port);
        Assert.Equal("testdb", result.Database);
        Assert.Equal("test_user", result.Username);
        Assert.Equal("p@ss/word", result.Password);
        Assert.Equal(SslMode.Require, result.SslMode);
        Assert.Equal(ChannelBinding.Require, result.ChannelBinding);
    }

    [Fact]
    public void Accepts_postgres_scheme_and_explicit_port()
    {
        var result = new NpgsqlConnectionStringBuilder(
            ConnectionStringConverter.ToNpgsql("postgres://u:p@localhost:6543/db"));

        Assert.Equal("localhost", result.Host);
        Assert.Equal(6543, result.Port);
        Assert.Equal("db", result.Database);
    }

    [Fact]
    public void Returns_key_value_strings_unchanged()
    {
        const string keyValue = "Host=localhost;Database=db;Username=u;Password=p";

        Assert.Equal(keyValue, ConnectionStringConverter.ToNpgsql(keyValue));
    }

    [Fact]
    public void Rejects_empty_input()
    {
        Assert.Throws<ArgumentException>(() => ConnectionStringConverter.ToNpgsql(" "));
    }
}
