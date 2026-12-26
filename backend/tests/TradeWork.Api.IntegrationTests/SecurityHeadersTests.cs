using System.Net;

namespace TradeWork.Api.IntegrationTests;

[Collection(ApiCollection.Name)]
public class SecurityHeadersTests(ApiFactory factory)
{
    [Theory]
    [InlineData("/health/live", HttpStatusCode.OK)]
    [InlineData("/api/v1/jobs/feed", HttpStatusCode.Unauthorized)]
    [InlineData("/missing", HttpStatusCode.NotFound)]
    public async Task Response_DisablesContentTypeSniffing(string path, HttpStatusCode status)
    {
        var client = factory.CreateClient();

        var response = await client.GetAsync(path);

        Assert.Equal(status, response.StatusCode);
        Assert.Equal("nosniff", Assert.Single(response.Headers.GetValues("X-Content-Type-Options")));
    }
}
