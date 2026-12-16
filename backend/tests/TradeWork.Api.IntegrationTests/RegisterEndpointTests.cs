using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Npgsql;

namespace TradeWork.Api.IntegrationTests;

[Collection(ApiCollection.Name)]
public class RegisterEndpointTests(ApiFactory factory)
{
    private const string Password = "correct-horse-battery";

    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task Register_CreatesUser()
    {
        var email = NewEmail();

        var response = await RegisterAsync(email, role: "Pro");

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(email, body.GetProperty("email").GetString());
        Assert.Equal("Pro", body.GetProperty("role").GetString());
        Assert.NotEqual(Guid.Empty, body.GetProperty("id").GetGuid());
    }

    [Fact]
    public async Task Register_StoresHashInsteadOfPassword()
    {
        var email = NewEmail();

        await RegisterAsync(email);

        var storedHash = await GetPasswordHashAsync(email);
        Assert.NotNull(storedHash);
        Assert.Equal(PasswordVerificationResult.Success, Verify(storedHash, Password));
        Assert.Equal(PasswordVerificationResult.Failed, Verify(storedHash, "wrong-password"));
    }

    [Fact]
    public async Task Register_RejectsDuplicateEmailIgnoringCase()
    {
        var email = NewEmail();
        await RegisterAsync(email);

        var response = await RegisterAsync(email.ToUpperInvariant());

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Register_AllowsOnlyOneOfTwoSimultaneousRequests()
    {
        var email = NewEmail();

        var responses = await Task.WhenAll(RegisterAsync(email), RegisterAsync(email));

        var statuses = responses.Select(response => response.StatusCode).Order();
        Assert.Equal([HttpStatusCode.Created, HttpStatusCode.Conflict], statuses);
    }

    [Theory]
    [InlineData("not-an-email", Password, "Client")]
    [InlineData("short-password@example.com", "short", "Client")]
    [InlineData("missing-role@example.com", Password, null)]
    [InlineData("unknown-role@example.com", Password, "Admin")]
    public async Task Register_RejectsInvalidInput(string email, string password, string? role)
    {
        var response = await RegisterAsync(email, password, role);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    private static PasswordVerificationResult Verify(string hash, string password) =>
        new PasswordHasher<object>().VerifyHashedPassword(new object(), hash, password);

    private static string NewEmail() => $"{Guid.NewGuid():N}@example.com";

    private Task<HttpResponseMessage> RegisterAsync(
        string email,
        string password = Password,
        string? role = "Client"
    ) =>
        _client.PostAsJsonAsync(
            "/api/v1/auth/register",
            new
            {
                email,
                password,
                displayName = "Test User",
                role,
            }
        );

    private async Task<string?> GetPasswordHashAsync(string email)
    {
        await using var dataSource = NpgsqlDataSource.Create(factory.ConnectionString);
        await using var command = dataSource.CreateCommand(
            "SELECT password_hash FROM users WHERE email = $1"
        );
        command.Parameters.Add(new() { Value = email });
        return (string?)await command.ExecuteScalarAsync();
    }
}
