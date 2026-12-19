using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace TradeWork.Api.IntegrationTests;

[Collection(ApiCollection.Name)]
public class BidEndpointsTests(ApiFactory factory)
{
    [Fact]
    public async Task Place_CreatesBidTheClientCanSee()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var pro = await factory.CreateSignedInClientAsync("Pro");
        var jobId = await PostJobAsync(client);

        var response = await PlaceBidAsync(pro, jobId, message: "  I can start on Monday.  ");

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var bid = Assert.Single(await ListBidsAsync(client, jobId));
        Assert.Equal("Test User", bid.GetProperty("proName").GetString());
        Assert.Equal(150, bid.GetProperty("amount").GetInt32());
        Assert.Equal(2, bid.GetProperty("estimatedDays").GetInt32());
        Assert.Equal("I can start on Monday.", bid.GetProperty("message").GetString());
        Assert.Equal("Pending", bid.GetProperty("status").GetString());
    }

    [Theory]
    [InlineData("Client", HttpStatusCode.Forbidden)]
    [InlineData(null, HttpStatusCode.Unauthorized)]
    public async Task Place_IsOnlyForPros(string? role, HttpStatusCode expected)
    {
        var owner = await factory.CreateSignedInClientAsync("Client");
        var bidder = role is null
            ? factory.CreateClient()
            : await factory.CreateSignedInClientAsync(role);

        var response = await PlaceBidAsync(bidder, await PostJobAsync(owner));

        Assert.Equal(expected, response.StatusCode);
    }

    [Theory]
    [InlineData(0, 2, "I can help.")]
    [InlineData(1_000_001, 2, "I can help.")]
    [InlineData(150, 0, "I can help.")]
    [InlineData(150, 366, "I can help.")]
    [InlineData(150, 2, "   ")]
    public async Task Place_RejectsInvalidInput(int amount, int estimatedDays, string message)
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var pro = await factory.CreateSignedInClientAsync("Pro");
        var jobId = await PostJobAsync(client);

        var response = await PlaceBidAsync(pro, jobId, amount, estimatedDays, message);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Place_AllowsOneBidPerPro()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var pro = await factory.CreateSignedInClientAsync("Pro");
        var jobId = await PostJobAsync(client);

        var responses = await Task.WhenAll(
            Enumerable.Range(0, 5).Select(_ => PlaceBidAsync(pro, jobId))
        );

        Assert.Single(responses, response => response.StatusCode == HttpStatusCode.Created);
        Assert.Equal(
            4,
            responses.Count(response => response.StatusCode == HttpStatusCode.Conflict)
        );
        Assert.Single(await ListBidsAsync(client, jobId));
    }

    [Fact]
    public async Task Place_RejectsAwardedOrMissingJob()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var pro = await factory.CreateSignedInClientAsync("Pro");
        var awardedJobId = await PostJobAsync(client);
        await AwardAsync(awardedJobId);

        var awarded = await PlaceBidAsync(pro, awardedJobId);
        var missing = await PlaceBidAsync(pro, Guid.NewGuid());

        Assert.Equal(HttpStatusCode.Conflict, awarded.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
    }

    [Fact]
    public async Task List_ShowsProsOnlyTheirOwnBid()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var firstPro = await factory.CreateSignedInClientAsync("Pro");
        var secondPro = await factory.CreateSignedInClientAsync("Pro");
        var thirdPro = await factory.CreateSignedInClientAsync("Pro");
        var jobId = await PostJobAsync(client);
        await PlaceBidAsync(firstPro, jobId, amount: 110);
        await PlaceBidAsync(secondPro, jobId, amount: 120);

        Assert.Equal([110, 120], Amounts(await ListBidsAsync(client, jobId)));
        Assert.Equal([120], Amounts(await ListBidsAsync(secondPro, jobId)));
        Assert.Empty(await ListBidsAsync(thirdPro, jobId));
    }

    [Fact]
    public async Task List_HidesBidsFromOtherClients()
    {
        var owner = await factory.CreateSignedInClientAsync("Client");
        var otherClient = await factory.CreateSignedInClientAsync("Client");
        var jobId = await PostJobAsync(owner);

        var response = await otherClient.GetAsync($"/api/v1/jobs/{jobId}/bids");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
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

    private static Task<HttpResponseMessage> PlaceBidAsync(
        HttpClient pro,
        Guid jobId,
        int amount = 150,
        int estimatedDays = 2,
        string message = "I can help."
    ) =>
        pro.PostAsJsonAsync(
            $"/api/v1/jobs/{jobId}/bids",
            new
            {
                amount,
                estimatedDays,
                message,
            }
        );

    private static async Task<List<JsonElement>> ListBidsAsync(HttpClient client, Guid jobId) =>
        (await client.GetFromJsonAsync<List<JsonElement>>($"/api/v1/jobs/{jobId}/bids"))!;

    private static IEnumerable<int> Amounts(List<JsonElement> bids) =>
        bids.Select(bid => bid.GetProperty("amount").GetInt32());

    private async Task AwardAsync(Guid jobId)
    {
        await using var dataSource = Npgsql.NpgsqlDataSource.Create(factory.ConnectionString);
        await using var command = dataSource.CreateCommand(
            "UPDATE jobs SET status = 'Awarded' WHERE id = $1"
        );
        command.Parameters.Add(new() { Value = jobId });
        await command.ExecuteNonQueryAsync();
    }
}
