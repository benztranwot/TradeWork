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
        var connectionString = new NpgsqlConnectionStringBuilder(factory.ConnectionString)
        {
            Database = "demo",
        }.ConnectionString;
        Assert.True(DatabaseMigrator.Run(connectionString).Successful);
        await DemoData.SeedAsync(connectionString, oldPassword);
        await DemoData.SeedAsync(connectionString, newPassword);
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

    private static Task<HttpResponseMessage> LoginAsync(HttpClient client, string password) =>
        client.PostAsJsonAsync(
            "/api/v1/auth/login",
            new { email = "demo.client@example.com", password }
        );
}
