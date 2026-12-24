using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace TradeWork.Api.IntegrationTests;

[Collection(ApiCollection.Name)]
public class JobEndpointsTests(ApiFactory factory)
{
    private const short Plumber = 3;
    private const short Painter = 6;
    private const short Roofer = 7;

    [Fact]
    public async Task Trades_AreListedWithoutSigningIn()
    {
        var trades = await factory.CreateClient().GetFromJsonAsync<JsonElement>("/api/v1/trades");

        Assert.Equal(9, trades.GetArrayLength());
        Assert.Equal("Carpenter", trades[0].GetProperty("name").GetString());
    }

    [Fact]
    public async Task Post_CreatesJobThatCanBeOpened()
    {
        var client = await factory.CreateSignedInClientAsync("Client");

        var response = await PostJobAsync(client, title: "  Fix a leaking tap  ");

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var job = await client.GetFromJsonAsync<JsonElement>(response.Headers.Location);
        Assert.Equal("Fix a leaking tap", job.GetProperty("title").GetString());
        Assert.Equal("Plumber", job.GetProperty("tradeName").GetString());
        Assert.Equal("Open", job.GetProperty("status").GetString());
        Assert.Equal("02134", job.GetProperty("zip").GetString());
    }

    [Theory]
    [InlineData("Pro", HttpStatusCode.Forbidden)]
    [InlineData(null, HttpStatusCode.Unauthorized)]
    public async Task Post_IsOnlyForClients(string? role, HttpStatusCode expected)
    {
        var client = role is null
            ? factory.CreateClient()
            : await factory.CreateSignedInClientAsync(role);

        var response = await PostJobAsync(client);

        Assert.Equal(expected, response.StatusCode);
    }

    [Theory]
    [InlineData("   ", Plumber, 100, 200, "02134")]
    [InlineData("Fix a tap", 0, 100, 200, "02134")]
    [InlineData("Fix a tap", 999, 100, 200, "02134")]
    [InlineData("Fix a tap", Plumber, 0, 200, "02134")]
    [InlineData("Fix a tap", Plumber, 300, 200, "02134")]
    [InlineData("Fix a tap", Plumber, 100, 200, "2134")]
    public async Task Post_RejectsInvalidInput(
        string title,
        short tradeId,
        int budgetMin,
        int budgetMax,
        string zip
    )
    {
        var client = await factory.CreateSignedInClientAsync("Client");

        var response = await PostJobAsync(client, title, tradeId, budgetMin, budgetMax, zip);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Mine_ListsOnlyTheClientsOwnJobs()
    {
        var pat = await factory.CreateSignedInClientAsync("Client");
        var other = await factory.CreateSignedInClientAsync("Client");
        await PostJobAsync(pat, title: "Pat's job");
        await PostJobAsync(other, title: "Someone else's job");

        var page = await pat.GetFromJsonAsync<JsonElement>("/api/v1/jobs/mine");

        Assert.Equal(["Pat's job"], Titles(page));
    }

    [Fact]
    public async Task Mine_CountsTheBidsOnEachJob()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var busy = await PostJobAsync(client, title: "Two bids");
        await PostJobAsync(client, title: "No bids");
        for (var number = 1; number <= 2; number++)
        {
            var pro = await factory.CreateSignedInClientAsync("Pro");
            var bid = await pro.PostAsJsonAsync(
                $"{busy.Headers.Location}/bids",
                new
                {
                    amount = 150,
                    estimatedDays = 2,
                    message = "I can help.",
                }
            );
            bid.EnsureSuccessStatusCode();
        }

        var page = await client.GetFromJsonAsync<JsonElement>("/api/v1/jobs/mine");

        Assert.Equal(["No bids", "Two bids"], Titles(page));
        Assert.Equal(
            [0, 2],
            page.GetProperty("items")
                .EnumerateArray()
                .Select(job => job.GetProperty("bidCount").GetInt32())
        );
    }

    [Fact]
    public async Task Feed_ListsOpenJobsOfOneTradeNewestFirst()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var pro = await factory.CreateSignedInClientAsync("Pro");
        await PostJobAsync(client, title: "First", tradeId: Painter);
        await PostJobAsync(client, title: "Wrong trade");
        var awarded = await PostJobAsync(client, title: "Taken", tradeId: Painter);
        await PostJobAsync(client, title: "Second", tradeId: Painter);
        await AwardAsync(await JobIdAsync(awarded));

        var page = await pro.GetFromJsonAsync<JsonElement>($"/api/v1/jobs/feed?tradeId={Painter}");

        Assert.Equal(["Second", "First"], Titles(page));
    }

    [Fact]
    public async Task Feed_ReturnsEveryJobOnceWhileJobsChange()
    {
        var client = await factory.CreateSignedInClientAsync("Client");
        var pro = await factory.CreateSignedInClientAsync("Pro");
        for (var number = 1; number <= 21; number++)
        {
            await PostJobAsync(client, title: $"Job {number}", tradeId: Roofer);
        }

        var url = $"/api/v1/jobs/feed?tradeId={Roofer}";
        var first = await pro.GetFromJsonAsync<JsonElement>(url);
        var cursor = first.GetProperty("nextCursor").GetGuid();
        await PostJobAsync(client, title: "Posted while browsing", tradeId: Roofer);
        await AwardAsync(cursor);
        var second = await pro.GetFromJsonAsync<JsonElement>($"{url}&cursor={cursor}");

        Assert.Equal(20, Titles(first).Count);
        Assert.Equal(["Job 1"], Titles(second));
        Assert.Equal(JsonValueKind.Null, second.GetProperty("nextCursor").ValueKind);
    }

    [Theory]
    [InlineData("Client", "/api/v1/jobs/feed", HttpStatusCode.Forbidden)]
    [InlineData("Pro", "/api/v1/jobs/mine", HttpStatusCode.Forbidden)]
    [InlineData("Client", "/api/v1/jobs/mine?page=0", HttpStatusCode.BadRequest)]
    [InlineData("Pro", "/api/v1/jobs/feed?cursor=2", HttpStatusCode.BadRequest)]
    [InlineData(
        "Pro",
        "/api/v1/jobs/019b0000-0000-7000-8000-000000000000",
        HttpStatusCode.NotFound
    )]
    public async Task Get_RejectsWrongRolePageOrId(string role, string url, HttpStatusCode expected)
    {
        var client = await factory.CreateSignedInClientAsync(role);

        var response = await client.GetAsync(url);

        Assert.Equal(expected, response.StatusCode);
    }

    [Fact]
    public async Task Get_HidesJobFromOtherClients()
    {
        var owner = await factory.CreateSignedInClientAsync("Client");
        var otherClient = await factory.CreateSignedInClientAsync("Client");
        var pro = await factory.CreateSignedInClientAsync("Pro");
        var url = (await PostJobAsync(owner)).Headers.Location;

        Assert.Equal(HttpStatusCode.OK, (await owner.GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await pro.GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await otherClient.GetAsync(url)).StatusCode);
    }

    private static Task<HttpResponseMessage> PostJobAsync(
        HttpClient client,
        string title = "Fix a tap",
        short tradeId = Plumber,
        int budgetMin = 100,
        int budgetMax = 200,
        string zip = "02134"
    ) =>
        client.PostAsJsonAsync(
            "/api/v1/jobs",
            new
            {
                tradeId,
                title,
                description = "The kitchen tap drips all night.",
                budgetMin,
                budgetMax,
                zip,
            }
        );

    private static async Task<Guid> JobIdAsync(HttpResponseMessage posted)
    {
        var job = await posted.Content.ReadFromJsonAsync<JsonElement>();
        return job.GetProperty("id").GetGuid();
    }

    private async Task AwardAsync(Guid jobId)
    {
        await using var dataSource = Npgsql.NpgsqlDataSource.Create(factory.ConnectionString);
        await using var command = dataSource.CreateCommand(
            "UPDATE jobs SET status = 'Awarded' WHERE id = $1"
        );
        command.Parameters.Add(new() { Value = jobId });
        await command.ExecuteNonQueryAsync();
    }

    private static List<string?> Titles(JsonElement page) =>
        page.GetProperty("items")
            .EnumerateArray()
            .Select(job => job.GetProperty("title").GetString())
            .ToList();
}
