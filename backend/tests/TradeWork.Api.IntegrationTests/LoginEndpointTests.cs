using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using TradeWork.Domain.Users;
using TradeWork.Infrastructure.Auth;

namespace TradeWork.Api.IntegrationTests;

[Collection(ApiCollection.Name)]
public class LoginEndpointTests(ApiFactory factory)
{
    private const string Password = "correct-horse-battery";

    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task Login_ReturnsTokenThatIdentifiesTheUser()
    {
        var email = await RegisterAsync("Pro");

        var login = await LoginAsync(email.ToUpperInvariant(), Password);
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
        var body = await login.Content.ReadFromJsonAsync<JsonElement>();

        var me = await GetMeAsync(body.GetProperty("accessToken").GetString());

        Assert.Equal(HttpStatusCode.OK, me.StatusCode);
        var user = await me.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(email, user.GetProperty("email").GetString());
        Assert.Equal("Pro", user.GetProperty("role").GetString());
    }

    [Fact]
    public async Task Login_GivesSameAnswerForWrongPasswordAndUnknownEmail()
    {
        var email = await RegisterAsync();

        var wrongPassword = await LoginAsync(email, "wrong-password");
        var unknownEmail = await LoginAsync(NewEmail(), Password);

        Assert.Equal(HttpStatusCode.Unauthorized, wrongPassword.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, unknownEmail.StatusCode);
        Assert.Equal(await ReadTitleAsync(wrongPassword), await ReadTitleAsync(unknownEmail));
    }

    [Fact]
    public async Task Me_RejectsMissingToken()
    {
        var response = await GetMeAsync(null);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Me_RejectsTokenSignedWithAnotherKey()
    {
        var token = IssueToken(
            Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)),
            lifetimeMinutes: 5
        );

        var response = await GetMeAsync(token);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Contains("invalid_token", response.Headers.WwwAuthenticate.ToString());
    }

    [Fact]
    public async Task Me_RejectsExpiredToken()
    {
        var realKey = factory.Services.GetRequiredService<JwtOptions>().SigningKey;

        var response = await GetMeAsync(IssueToken(realKey, lifetimeMinutes: 5, hoursAgo: 1));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Contains("expired", response.Headers.WwwAuthenticate.ToString());
    }

    [Fact]
    public async Task Login_LimitsAttemptsPerClientAddress()
    {
        const int limit = 3;
        var client = factory
            .WithWebHostBuilder(builder =>
            {
                builder.UseSetting("RateLimits:AuthRequestsPerMinute", limit.ToString());
                builder.UseSetting("ClientIpHeader", "Test-Client-IP");
            })
            .CreateClient();

        for (var attempt = 0; attempt < limit; attempt++)
        {
            var allowed = await LoginFromAsync(client, "203.0.113.1");
            Assert.Equal(HttpStatusCode.Unauthorized, allowed.StatusCode);
        }

        var blocked = await LoginFromAsync(client, "203.0.113.1");
        var otherAddress = await LoginFromAsync(client, "203.0.113.2");

        Assert.Equal(HttpStatusCode.TooManyRequests, blocked.StatusCode);
        Assert.NotNull(blocked.Headers.RetryAfter);
        Assert.Equal(HttpStatusCode.Unauthorized, otherAddress.StatusCode);
    }

    private static string NewEmail() => $"{Guid.NewGuid():N}@example.com";

    private async Task<string> RegisterAsync(string role = "Client")
    {
        var email = NewEmail();
        var response = await _client.PostAsJsonAsync(
            "/api/v1/auth/register",
            new
            {
                email,
                password = Password,
                displayName = "Test User",
                role,
            }
        );
        response.EnsureSuccessStatusCode();
        return email;
    }

    private Task<HttpResponseMessage> LoginAsync(string email, string password) =>
        _client.PostAsJsonAsync("/api/v1/auth/login", new { email, password });

    private static Task<HttpResponseMessage> LoginFromAsync(HttpClient client, string address)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/login")
        {
            Content = JsonContent.Create(new { email = NewEmail(), password = Password }),
        };
        request.Headers.Add("Test-Client-IP", address);
        return client.SendAsync(request);
    }

    private Task<HttpResponseMessage> GetMeAsync(string? token)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, "/api/v1/me");
        if (token is not null)
        {
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        }
        return _client.SendAsync(request);
    }

    private static async Task<string?> ReadTitleAsync(HttpResponseMessage response)
    {
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        return body.GetProperty("title").GetString();
    }

    private string IssueToken(string signingKey, int lifetimeMinutes, int hoursAgo = 0)
    {
        var settings = factory.Services.GetRequiredService<JwtOptions>();
        var issuer = new JwtTokenIssuer(
            new JwtOptions
            {
                Issuer = settings.Issuer,
                Audience = settings.Audience,
                SigningKey = signingKey,
                LifetimeMinutes = lifetimeMinutes,
            },
            new ShiftedClock(TimeSpan.FromHours(-hoursAgo))
        );
        var user = new User(Guid.CreateVersion7(), NewEmail(), "Test User", UserRole.Client);
        return issuer.Issue(user).Value;
    }

    private sealed class ShiftedClock(TimeSpan offset) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => base.GetUtcNow() + offset;
    }
}
