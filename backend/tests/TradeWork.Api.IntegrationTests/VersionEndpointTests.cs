using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;

namespace TradeWork.Api.IntegrationTests;

public class VersionEndpointTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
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
