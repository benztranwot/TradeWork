using System.Net;

namespace TradeWork.Api.IntegrationTests;

[Collection(ApiCollection.Name)]
public class HealthEndpointsTests(ApiFactory factory)
{
    [Fact]
    public async Task Live_ReturnsOk()
    {
        var client = factory.CreateClient();

        var response = await client.GetAsync("/health/live");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
