using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;

namespace TradeWork.Api.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class RateLimitTests(ApiFactory factory) : IAsyncLifetime
{
    private const int Limit = 2;

    private readonly WebApplicationFactory<Program> _limitedFactory = factory.WithWebHostBuilder(
        builder =>
        {
            builder.UseSetting("RateLimits:JobPostsPerMinute", Limit.ToString());
            builder.UseSetting("RateLimits:BidsPerMinute", Limit.ToString());
        }
    );

    public Task InitializeAsync() => Task.CompletedTask;

    public async Task DisposeAsync() => await _limitedFactory.DisposeAsync();

    [Fact]
    public async Task PostJob_LimitsEachClientSeparately()
    {
        var client = await _limitedFactory.CreateSignedInClientAsync("Client");
        var otherClient = await _limitedFactory.CreateSignedInClientAsync("Client");

        for (var attempt = 0; attempt < Limit; attempt++)
        {
            Assert.Equal(HttpStatusCode.Created, (await PostJobAsync(client)).StatusCode);
        }
        var blocked = await PostJobAsync(client);
        var other = await PostJobAsync(otherClient);
        var reading = await client.GetAsync("/api/v1/jobs/mine");

        AssertBlocked(blocked);
        Assert.Equal(HttpStatusCode.Created, other.StatusCode);
        Assert.Equal(HttpStatusCode.OK, reading.StatusCode);
    }

    [Fact]
    public async Task PlaceBid_LimitsEachProSeparately()
    {
        var jobIds = await PostJobsAsync(Limit + 1);
        var pro = await _limitedFactory.CreateSignedInClientAsync("Pro");
        var otherPro = await _limitedFactory.CreateSignedInClientAsync("Pro");

        foreach (var jobId in jobIds.Take(Limit))
        {
            Assert.Equal(HttpStatusCode.Created, (await PlaceBidAsync(pro, jobId)).StatusCode);
        }
        var blocked = await PlaceBidAsync(pro, jobIds[Limit]);
        var other = await PlaceBidAsync(otherPro, jobIds[Limit]);

        AssertBlocked(blocked);
        Assert.Equal(HttpStatusCode.Created, other.StatusCode);
    }

    [Fact]
    public async Task PostJob_WithoutSignIn_IsNeverCounted()
    {
        var anonymous = _limitedFactory.CreateClient();

        for (var attempt = 0; attempt <= Limit; attempt++)
        {
            var response = await PostJobAsync(anonymous);
            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        }
    }

    private static void AssertBlocked(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.TooManyRequests, response.StatusCode);
        Assert.InRange(response.Headers.RetryAfter!.Delta!.Value.TotalSeconds, 1, 60);
    }

    private async Task<List<Guid>> PostJobsAsync(int count)
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var jobIds = new List<Guid>();
        for (var number = 0; number < count; number++)
        {
            var response = await PostJobAsync(client);
            var job = await response.Content.ReadFromJsonAsync<JsonElement>();
            jobIds.Add(job.GetProperty("id").GetGuid());
        }
        return jobIds;
    }

    private static Task<HttpResponseMessage> PostJobAsync(HttpClient client) =>
        client.PostAsJsonAsync(
            "/api/v1/jobs",
            new
            {
                tradeId = 3,
                title = "Fix a tap",
                description = "The kitchen tap drips all night.",
                budgetMin = 100,
                budgetMax = 200,
                zip = "02134",
            }
        );

    private static Task<HttpResponseMessage> PlaceBidAsync(HttpClient pro, Guid jobId) =>
        pro.PostAsJsonAsync(
            $"/api/v1/jobs/{jobId}/bids",
            new
            {
                amount = 150,
                estimatedDays = 1,
                message = "I can start tomorrow.",
            }
        );
}
