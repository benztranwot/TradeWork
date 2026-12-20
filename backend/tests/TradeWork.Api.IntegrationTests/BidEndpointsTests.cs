using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Npgsql;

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
        var winner = await factory.CreateSignedInClientAsync("Pro");
        var awardedJobId = await PostJobAsync(client);
        await AcceptAsync(client, awardedJobId, await AddBidAsync(winner, awardedJobId));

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

    [Fact]
    public async Task Mine_ListsOwnBidsWonThenWaitingThenDeclined()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var pro = await factory.CreateSignedInClientAsync("Pro");
        var otherPro = await factory.CreateSignedInClientAsync("Pro");
        var wonJobId = await PostJobAsync(client, "Won");
        var lostJobId = await PostJobAsync(client, "Lost");
        var olderJobId = await PostJobAsync(client, "Waiting, older");
        var newerJobId = await PostJobAsync(client, "Waiting, newer");
        var otherJobId = await PostJobAsync(client, "Someone else's bid");
        var winningBidId = await AddBidAsync(pro, wonJobId);
        await AddBidAsync(pro, olderJobId);
        await AddBidAsync(pro, newerJobId);
        await AddBidAsync(pro, lostJobId);
        await AddBidAsync(otherPro, otherJobId);
        await AcceptAsync(client, wonJobId, winningBidId);
        await AcceptAsync(client, lostJobId, await AddBidAsync(otherPro, lostJobId));

        var page = await pro.GetFromJsonAsync<JsonElement>("/api/v1/bids/mine");

        var bids = page.GetProperty("items").EnumerateArray().ToList();
        Assert.Equal(["Won", "Waiting, newer", "Waiting, older", "Lost"], JobTitles(page));
        Assert.Equal(["Accepted", "Pending", "Pending", "Declined"], Statuses(bids));
        Assert.Equal(wonJobId, bids[0].GetProperty("jobId").GetGuid());
        Assert.Equal("Plumber", bids[0].GetProperty("tradeName").GetString());
        Assert.Equal(150, bids[0].GetProperty("amount").GetInt32());
    }

    [Fact]
    public async Task Mine_ReturnsEveryBidOnceAcrossPages()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var pro = await factory.CreateSignedInClientAsync("Pro");
        for (var number = 1; number <= 21; number++)
        {
            await AddBidAsync(pro, await PostJobAsync(client, $"Job {number}"));
        }

        var first = await pro.GetFromJsonAsync<JsonElement>("/api/v1/bids/mine");
        var second = await pro.GetFromJsonAsync<JsonElement>("/api/v1/bids/mine?page=2");

        Assert.Equal(20, JobTitles(first).Count);
        Assert.Equal(2, first.GetProperty("nextPage").GetInt32());
        Assert.Equal(["Job 1"], JobTitles(second));
        Assert.Equal(JsonValueKind.Null, second.GetProperty("nextPage").ValueKind);
    }

    [Theory]
    [InlineData("Client", "/api/v1/bids/mine", HttpStatusCode.Forbidden)]
    [InlineData(null, "/api/v1/bids/mine", HttpStatusCode.Unauthorized)]
    [InlineData("Pro", "/api/v1/bids/mine?page=0", HttpStatusCode.BadRequest)]
    public async Task Mine_RejectsWrongRoleOrPage(string? role, string url, HttpStatusCode expected)
    {
        var client = role is null
            ? factory.CreateClient()
            : await factory.CreateSignedInClientAsync(role);

        var response = await client.GetAsync(url);

        Assert.Equal(expected, response.StatusCode);
    }

    [Fact]
    public async Task Accept_AwardsJobAndDeclinesOtherBids()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var winner = await factory.CreateSignedInClientAsync("Pro");
        var loser = await factory.CreateSignedInClientAsync("Pro");
        var outsider = await factory.CreateSignedInClientAsync("Pro");
        var jobId = await PostJobAsync(client);
        var otherJobId = await PostJobAsync(client);
        var winningBidId = await AddBidAsync(winner, jobId);
        await AddBidAsync(loser, jobId);
        await AddBidAsync(loser, otherJobId);

        var response = await AcceptAsync(client, jobId, winningBidId);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var job = await client.GetFromJsonAsync<JsonElement>($"/api/v1/jobs/{jobId}");
        Assert.Equal("Awarded", job.GetProperty("status").GetString());
        Assert.Equal(["Accepted"], Statuses(await ListBidsAsync(winner, jobId)));
        Assert.Equal(["Declined"], Statuses(await ListBidsAsync(loser, jobId)));
        Assert.Equal(["Pending"], Statuses(await ListBidsAsync(loser, otherJobId)));

        var url = $"/api/v1/jobs/{jobId}";
        Assert.Equal(HttpStatusCode.OK, (await loser.GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await outsider.GetAsync(url)).StatusCode);
    }

    [Fact]
    public async Task Contact_IsSharedOnlyBetweenTheClientAndTheHiredPro()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var winner = await factory.CreateSignedInClientAsync("Pro");
        var loser = await factory.CreateSignedInClientAsync("Pro");
        var otherClient = await factory.CreateSignedInClientAsync("Client");
        var jobId = await PostJobAsync(client);
        var url = $"/api/v1/jobs/{jobId}/contact";
        var winningBidId = await AddBidAsync(winner, jobId);
        await AddBidAsync(loser, jobId);

        var beforeHiring = await client.GetAsync(url);
        await AcceptAsync(client, jobId, winningBidId);

        Assert.Equal(HttpStatusCode.NotFound, beforeHiring.StatusCode);
        var proContact = await client.GetFromJsonAsync<JsonElement>(url);
        var clientContact = await winner.GetFromJsonAsync<JsonElement>(url);
        Assert.Equal(await EmailOfAsync(winner), proContact.GetProperty("email").GetString());
        Assert.Equal(await EmailOfAsync(client), clientContact.GetProperty("email").GetString());
        Assert.Equal("Test User", clientContact.GetProperty("name").GetString());
        Assert.Equal(HttpStatusCode.NotFound, (await loser.GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await otherClient.GetAsync(url)).StatusCode);
        Assert.Equal(
            HttpStatusCode.Unauthorized,
            (await factory.CreateClient().GetAsync(url)).StatusCode
        );
    }

    [Fact]
    public async Task Accept_PicksOneWinnerWhenRequestsRace()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var jobId = await PostJobAsync(client);
        var bidIds = new List<Guid>();
        for (var number = 1; number <= 5; number++)
        {
            var pro = await factory.CreateSignedInClientAsync("Pro");
            bidIds.Add(await AddBidAsync(pro, jobId));
        }

        var responses = await Task.WhenAll(
            bidIds.Select(bidId => AcceptAsync(client, jobId, bidId))
        );

        Assert.Single(responses, response => response.StatusCode == HttpStatusCode.OK);
        Assert.Equal(
            4,
            responses.Count(response => response.StatusCode == HttpStatusCode.Conflict)
        );
        var statuses = Statuses(await ListBidsAsync(client, jobId)).ToList();
        Assert.Single(statuses, status => status == "Accepted");
        Assert.Equal(4, statuses.Count(status => status == "Declined"));
    }

    [Fact]
    public async Task Accept_CanBeRepeatedForTheSameBid()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var pro = await factory.CreateSignedInClientAsync("Pro");
        var jobId = await PostJobAsync(client);
        var bidId = await AddBidAsync(pro, jobId);

        var first = await AcceptAsync(client, jobId, bidId);
        var second = await AcceptAsync(client, jobId, bidId);

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(HttpStatusCode.OK, second.StatusCode);
    }

    [Fact]
    public async Task Accept_IsOnlyForTheJobOwner()
    {
        var owner = await factory.CreateSignedInClientAsync("Client");
        var otherClient = await factory.CreateSignedInClientAsync("Client");
        var pro = await factory.CreateSignedInClientAsync("Pro");
        var jobId = await PostJobAsync(owner);
        var otherJobId = await PostJobAsync(owner);
        var bidId = await AddBidAsync(pro, jobId);

        var byPro = await AcceptAsync(pro, jobId, bidId);
        var byOtherClient = await AcceptAsync(otherClient, jobId, bidId);
        var onOtherJob = await AcceptAsync(owner, otherJobId, bidId);

        Assert.Equal(HttpStatusCode.Forbidden, byPro.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, byOtherClient.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, onOtherJob.StatusCode);
        Assert.Equal(["Pending"], Statuses(await ListBidsAsync(owner, jobId)));
    }

    [Fact]
    public async Task Place_IsRejectedWhenJobIsAwardedMeanwhile()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var pro = await factory.CreateSignedInClientAsync("Pro");
        var jobId = await PostJobAsync(client);

        await using var dataSource = NpgsqlDataSource.Create(factory.ConnectionString);
        await using var connection = await dataSource.OpenConnectionAsync();
        await using var transaction = await connection.BeginTransactionAsync();
        await using var award = new NpgsqlCommand(
            "UPDATE jobs SET status = 'Awarded' WHERE id = $1",
            connection,
            transaction
        );
        award.Parameters.Add(new() { Value = jobId });
        await award.ExecuteNonQueryAsync();

        var placing = PlaceBidAsync(pro, jobId);
        await WaitUntilBlockedAsync(dataSource, placing);
        await transaction.CommitAsync();

        Assert.Equal(HttpStatusCode.Conflict, (await placing).StatusCode);
        Assert.Empty(await ListBidsAsync(client, jobId));
    }

    private static async Task WaitUntilBlockedAsync(NpgsqlDataSource dataSource, Task request)
    {
        await using var blocked = dataSource.CreateCommand(
            "SELECT EXISTS (SELECT 1 FROM pg_stat_activity WHERE wait_event_type = 'Lock')"
        );
        while (!request.IsCompleted && !(bool)(await blocked.ExecuteScalarAsync())!)
        {
            await Task.Delay(20);
        }
    }

    private static async Task<string?> EmailOfAsync(HttpClient user)
    {
        var me = await user.GetFromJsonAsync<JsonElement>("/api/v1/me");
        return me.GetProperty("email").GetString();
    }

    private static async Task<Guid> PostJobAsync(HttpClient client, string title = "Fix a tap")
    {
        var response = await client.PostAsJsonAsync(
            "/api/v1/jobs",
            new
            {
                tradeId = 3,
                title,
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

    private static async Task<Guid> AddBidAsync(HttpClient pro, Guid jobId)
    {
        var response = await PlaceBidAsync(pro, jobId);
        response.EnsureSuccessStatusCode();

        var bid = await response.Content.ReadFromJsonAsync<JsonElement>();
        return bid.GetProperty("id").GetGuid();
    }

    private static Task<HttpResponseMessage> AcceptAsync(
        HttpClient client,
        Guid jobId,
        Guid bidId
    ) => client.PostAsync($"/api/v1/jobs/{jobId}/bids/{bidId}/accept", null);

    private static async Task<List<JsonElement>> ListBidsAsync(HttpClient client, Guid jobId) =>
        (await client.GetFromJsonAsync<List<JsonElement>>($"/api/v1/jobs/{jobId}/bids"))!;

    private static IEnumerable<int> Amounts(List<JsonElement> bids) =>
        bids.Select(bid => bid.GetProperty("amount").GetInt32());

    private static List<string?> JobTitles(JsonElement page) =>
        page.GetProperty("items")
            .EnumerateArray()
            .Select(bid => bid.GetProperty("jobTitle").GetString())
            .ToList();

    private static IEnumerable<string?> Statuses(List<JsonElement> bids) =>
        bids.Select(bid => bid.GetProperty("status").GetString());
}
