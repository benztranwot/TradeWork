using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;

namespace TradeWork.Api.IntegrationTests;

public static class TestAccounts
{
    private const string Password = "correct-horse-battery";

    public static async Task<HttpClient> CreateSignedInClientAsync(
        this WebApplicationFactory<Program> factory,
        string role
    )
    {
        var client = factory.CreateClient();
        var email = $"{Guid.NewGuid():N}@example.com";

        var register = await client.PostAsJsonAsync(
            "/api/v1/auth/register",
            new
            {
                email,
                password = Password,
                displayName = "Test User",
                role,
            }
        );
        register.EnsureSuccessStatusCode();

        var login = await client.PostAsJsonAsync(
            "/api/v1/auth/login",
            new { email, password = Password }
        );
        var body = await login.Content.ReadFromJsonAsync<JsonElement>();

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue(
            "Bearer",
            body.GetProperty("accessToken").GetString()
        );
        return client;
    }
}
