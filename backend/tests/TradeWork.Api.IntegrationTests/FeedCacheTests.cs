using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Testcontainers.Redis;

namespace TradeWork.Api.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class FeedCacheTests(ApiFactory factory) : IAsyncLifetime
{
    private readonly RedisContainer _redis = new RedisBuilder("redis:8.12.2-alpine").Build();
    private WebApplicationFactory<Program> _cachedFactory = null!;

    public async Task InitializeAsync()
    {
        await _redis.StartAsync();
        _cachedFactory = factory.WithWebHostBuilder(builder =>
            builder.UseSetting("ConnectionStrings:Redis", _redis.GetConnectionString())
        );
    }

    public async Task DisposeAsync()
    {
        await _cachedFactory.DisposeAsync();
        await _redis.DisposeAsync();
    }

    [Fact]
    public async Task Feed_ShowsNewJobOnceTheCachedPageExpires()
    {
        var client = await _cachedFactory.CreateSignedInClientAsync("Client");
        var pro = await _cachedFactory.CreateSignedInClientAsync("Pro");
        var before = await ReadFeedIdsAsync(pro);

        var jobId = await PostJobAsync(client);
        var cached = await ReadFeedIdsAsync(pro);
        await Task.Delay(TimeSpan.FromSeconds(7));
        var refreshed = await ReadFeedIdsAsync(pro);

        Assert.Equal(before, cached);
        Assert.Contains(jobId, refreshed);
    }

    [Fact]
    public async Task Feed_KeepsPagesOfDifferentTradesApart()
    {
        var client = await _cachedFactory.CreateSignedInClientAsync("Client");
        var pro = await _cachedFactory.CreateSignedInClientAsync("Pro");
        var jobId = await PostJobAsync(client);

        var plumbing = await ReadFeedIdsAsync(pro, "?tradeId=3");
        var otherTrade = await ReadFeedIdsAsync(pro, "?tradeId=4");

        Assert.Contains(jobId, plumbing);
        Assert.DoesNotContain(jobId, otherTrade);
    }

    [Fact]
    public async Task Feed_WorksWhileRedisIsDown()
    {
        var client = await _cachedFactory.CreateSignedInClientAsync("Client");
        var pro = await _cachedFactory.CreateSignedInClientAsync("Pro");
        await ReadFeedIdsAsync(pro);
        await _redis.StopAsync();

        var jobId = await PostJobAsync(client);
        await Task.Delay(TimeSpan.FromSeconds(2));
        var response = await pro.GetAsync("/api/v1/jobs/feed");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains(jobId, await ReadFeedIdsAsync(pro));
    }

    private static async Task<List<Guid>> ReadFeedIdsAsync(HttpClient pro, string query = "")
    {
        var page = await pro.GetFromJsonAsync<JsonElement>($"/api/v1/jobs/feed{query}");
        return page.GetProperty("items")
            .EnumerateArray()
            .Select(job => job.GetProperty("id").GetGuid())
            .ToList();
    }

    private static async Task<Guid> PostJobAsync(HttpClient client)
    {
        var response = await client.PostAsJsonAsync(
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
        response.EnsureSuccessStatusCode();
        var job = await response.Content.ReadFromJsonAsync<JsonElement>();
        return job.GetProperty("id").GetGuid();
    }
}
