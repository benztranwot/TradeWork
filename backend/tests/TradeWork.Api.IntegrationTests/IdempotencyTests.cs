using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Npgsql;

namespace TradeWork.Api.IntegrationTests;

[Collection(ApiCollection.Name)]
public class IdempotencyTests(ApiFactory factory)
{
    [Fact]
    public async Task PostJob_CreatesOneJobWhenTheSameRequestArrivesSeveralTimes()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var key = Guid.NewGuid().ToString();

        var responses = await Task.WhenAll(
            Enumerable.Range(0, 5).Select(_ => PostJobAsync(client, key))
        );

        Assert.All(responses, response =>
            Assert.Equal(HttpStatusCode.Created, response.StatusCode)
        );
        var ids = await Task.WhenAll(responses.Select(ReadIdAsync));
        Assert.Single(ids.Distinct());
        Assert.Equal(1, await CountJobsAsync(client));
    }

    [Fact]
    public async Task PostJob_RejectsKeyReusedWithDifferentDetails()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var key = Guid.NewGuid().ToString();
        await PostJobAsync(client, key);

        var response = await PostJobAsync(client, key, title: "Paint a fence");

        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
        Assert.Equal(1, await CountJobsAsync(client));
    }

    [Fact]
    public async Task PostJob_KeepsKeysOfDifferentUsersApart()
    {
        var pat = await factory.CreateSignedInClientAsync("Client");
        var other = await factory.CreateSignedInClientAsync("Client");
        var key = Guid.NewGuid().ToString();

        var patsJob = await ReadIdAsync(await PostJobAsync(pat, key));
        var otherJob = await ReadIdAsync(await PostJobAsync(other, key));

        Assert.NotEqual(patsJob, otherJob);
    }

    [Fact]
    public async Task PostJob_ForgetsKeyAfterADay()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var key = Guid.NewGuid();
        var first = await ReadIdAsync(await PostJobAsync(client, key.ToString()));
        await using var dataSource = NpgsqlDataSource.Create(factory.ConnectionString);
        await using var age = dataSource.CreateCommand(
            "UPDATE idempotency_keys SET created_at = now() - interval '25 hours' WHERE key = $1"
        );
        age.Parameters.Add(new() { Value = key });
        await age.ExecuteNonQueryAsync();

        var second = await ReadIdAsync(await PostJobAsync(client, key.ToString()));

        Assert.NotEqual(first, second);
    }

    [Fact]
    public async Task PostJob_DoesNotUseUpKeyWhenRejected()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var key = Guid.NewGuid().ToString();

        var rejected = await PostJobAsync(client, key, tradeId: 999);
        var corrected = await PostJobAsync(client, key);

        Assert.Equal(HttpStatusCode.BadRequest, rejected.StatusCode);
        Assert.Equal(HttpStatusCode.Created, corrected.StatusCode);
    }

    [Fact]
    public async Task PostJob_RejectsMalformedKey()
    {
        var client = await factory.CreateSignedInClientAsync("Client");

        var response = await PostJobAsync(client, "not-a-uuid");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task PlaceBid_ReturnsTheOriginalBidEvenAfterTheJobIsAwarded()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var pro = await factory.CreateSignedInClientAsync("Pro");
        var jobId = await ReadIdAsync(await PostJobAsync(client, Guid.NewGuid().ToString()));
        var key = Guid.NewGuid().ToString();

        var first = await PlaceBidAsync(pro, jobId, key);
        var bidId = await ReadIdAsync(first);
        var accept = await client.PostAsync($"/api/v1/jobs/{jobId}/bids/{bidId}/accept", null);
        var repeated = await PlaceBidAsync(pro, jobId, key);
        var changed = await PlaceBidAsync(pro, jobId, key, amount: 175);
        var withoutKey = await PlaceBidAsync(pro, jobId, null);

        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        Assert.Equal(HttpStatusCode.OK, accept.StatusCode);
        Assert.Equal(HttpStatusCode.Created, repeated.StatusCode);
        Assert.Equal(bidId, await ReadIdAsync(repeated));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, changed.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, withoutKey.StatusCode);
    }

    private static Task<HttpResponseMessage> PostJobAsync(
        HttpClient client,
        string key,
        string title = "Fix a tap",
        short tradeId = 3
    ) =>
        PostAsync(
            client,
            "/api/v1/jobs",
            key,
            new
            {
                tradeId,
                title,
                description = "The kitchen tap drips all night.",
                budgetMin = 100,
                budgetMax = 200,
                zip = "02134",
            }
        );

    private static Task<HttpResponseMessage> PlaceBidAsync(
        HttpClient pro,
        Guid jobId,
        string? key,
        int amount = 150
    ) =>
        PostAsync(
            pro,
            $"/api/v1/jobs/{jobId}/bids",
            key,
            new
            {
                amount,
                estimatedDays = 2,
                message = "I can help.",
            }
        );

    private static Task<HttpResponseMessage> PostAsync(
        HttpClient client,
        string url,
        string? key,
        object body
    )
    {
        var request = new HttpRequestMessage(HttpMethod.Post, url)
        {
            Content = JsonContent.Create(body),
        };
        if (key is not null)
        {
            request.Headers.Add("Idempotency-Key", key);
        }
        return client.SendAsync(request);
    }

    private static async Task<Guid> ReadIdAsync(HttpResponseMessage response)
    {
        response.EnsureSuccessStatusCode();
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        return body.GetProperty("id").GetGuid();
    }

    private static async Task<int> CountJobsAsync(HttpClient client)
    {
        var page = await client.GetFromJsonAsync<JsonElement>("/api/v1/jobs/mine");
        return page.GetProperty("items").GetArrayLength();
    }
}
