using System.Security.Cryptography;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Testcontainers.PostgreSql;
using TradeWork.Migrator;

namespace TradeWork.Api.IntegrationTests;

public sealed class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder(
        "postgres:16-alpine"
    ).Build();

    public string ConnectionString => _postgres.GetConnectionString();

    public async Task InitializeAsync()
    {
        await _postgres.StartAsync();

        var result = DatabaseMigrator.Run(ConnectionString);
        if (!result.Successful)
        {
            throw result.Error;
        }
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:Postgres", ConnectionString);
        builder.UseSetting(
            "Jwt:SigningKey",
            Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
        );
        builder.UseSetting("RateLimits:AuthRequestsPerMinute", "1000");
        builder.UseSetting("RateLimits:JobPostsPerMinute", "1000");
        builder.UseSetting("RateLimits:BidsPerMinute", "1000");
    }

    async Task IAsyncLifetime.DisposeAsync()
    {
        await DisposeAsync();
        await _postgres.DisposeAsync();
    }
}
