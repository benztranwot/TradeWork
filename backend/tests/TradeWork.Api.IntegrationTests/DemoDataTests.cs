using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Npgsql;
using TradeWork.Migrator;

namespace TradeWork.Api.IntegrationTests;

[Collection(ApiCollection.Name)]
public class DemoDataTests(ApiFactory factory)
{
    [Fact]
    public async Task Seed_CanRunAgainAndChangesThePassword()
    {
        const string oldPassword = "old-demo-password";
        const string newPassword = "new-demo-password";
        var connectionString = CreateDatabase("demo");
        Assert.Equal(DemoDataResult.Ready, await DemoData.SeedAsync(connectionString, oldPassword));
        Assert.Equal(DemoDataResult.Ready, await DemoData.SeedAsync(connectionString, newPassword));
        var client = factory
            .WithWebHostBuilder(builder =>
                builder.UseSetting("ConnectionStrings:Postgres", connectionString)
            )
            .CreateClient();

        var withOldPassword = await LoginAsync(client, oldPassword);
        var withNewPassword = await LoginAsync(client, newPassword);

        Assert.Equal(HttpStatusCode.Unauthorized, withOldPassword.StatusCode);
        Assert.Equal(HttpStatusCode.OK, withNewPassword.StatusCode);
        var session = await withNewPassword.Content.ReadFromJsonAsync<JsonElement>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue(
            "Bearer",
            session.GetProperty("accessToken").GetString()
        );
        var jobs = await client.GetFromJsonAsync<JsonElement>("/api/v1/jobs/mine");
        Assert.Equal(5, jobs.GetProperty("items").GetArrayLength());
    }

    [Fact]
    public async Task Seed_LeavesAnotherAccountWithADemoEmailAlone()
    {
        var connectionString = CreateDatabase("demo_email_taken");
        await using var dataSource = NpgsqlDataSource.Create(connectionString);
        await using var register = dataSource.CreateCommand(
            """
            INSERT INTO users (id, email, password_hash, role, display_name)
            VALUES (gen_random_uuid(), 'Demo.Pro@example.com', 'original', 'Pro', 'Visitor')
            """
        );
        await register.ExecuteNonQueryAsync();

        var result = await DemoData.SeedAsync(connectionString, "new-demo-password");

        Assert.Equal(DemoDataResult.EmailTaken, result);
        await using var users = dataSource.CreateCommand(
            "SELECT string_agg(password_hash, ',') FROM users"
        );
        Assert.Equal("original", await users.ExecuteScalarAsync());
    }

    [Theory]
    [InlineData(11)]
    [InlineData(129)]
    public async Task Seed_RejectsPasswordThatCannotBeUsedToSignIn(int length)
    {
        var result = await DemoData.SeedAsync(factory.ConnectionString, new string('a', length));

        Assert.Equal(DemoDataResult.InvalidPassword, result);
    }

    private string CreateDatabase(string name)
    {
        var connectionString = new NpgsqlConnectionStringBuilder(factory.ConnectionString)
        {
            Database = name,
        }.ConnectionString;
        Assert.True(DatabaseMigrator.Run(connectionString).Successful);
        return connectionString;
    }

    private static Task<HttpResponseMessage> LoginAsync(HttpClient client, string password) =>
        client.PostAsJsonAsync(
            "/api/v1/auth/login",
            new { email = "demo.client@example.com", password }
        );
}
