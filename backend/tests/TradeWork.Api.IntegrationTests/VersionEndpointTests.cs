using System.Net.Http.Json;

namespace TradeWork.Api.IntegrationTests;

[Collection(ApiCollection.Name)]
public class VersionEndpointTests(ApiFactory factory)
{
    [Fact]
    public async Task Version_ReturnsConfiguredVersion()
    {
        var client = factory
            .WithWebHostBuilder(builder => builder.UseSetting("APP_VERSION", "abc123"))
            .CreateClient();

        var body = await client.GetFromJsonAsync<VersionResponse>("/version");

        Assert.Equal("abc123", body?.Version);
    }

    private sealed record VersionResponse(string Version);
}
