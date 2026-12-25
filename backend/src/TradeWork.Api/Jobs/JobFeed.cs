using System.Diagnostics.Metrics;
using System.Text.Json;
using Microsoft.AspNetCore.Http.Json;
using Microsoft.Extensions.Caching.Hybrid;
using Microsoft.Extensions.Options;
using TradeWork.Application.Jobs;

namespace TradeWork.Api.Jobs;

public sealed class JobFeed(
    IJobRepository jobs,
    IOptions<JsonOptions> jsonOptions,
    HybridCache? cache = null
)
{
    private static readonly Meter Meter = new("TradeWork");

    private static readonly Counter<long> FeedLookups = Meter.CreateCounter<long>(
        "feed_cache_lookups",
        description: "Job feed requests. A miss ran its own database query."
    );

    private static readonly HybridCacheEntryOptions CacheOptions = new()
    {
        Expiration = TimeSpan.FromSeconds(5),
        LocalCacheExpiration = TimeSpan.FromSeconds(1),
    };

    public async Task<byte[]> GetPageJsonAsync(
        short? tradeId,
        Guid? cursor,
        CancellationToken cancellationToken
    )
    {
        if (cache is null)
        {
            return await LoadAsync(cancellationToken);
        }

        var result = "hit";
        var page = await cache.GetOrCreateAsync(
            $"feed:v2:{tradeId}:{cursor}",
            async token =>
            {
                result = "miss";
                return await LoadAsync(token);
            },
            CacheOptions,
            cancellationToken: cancellationToken
        );

        FeedLookups.Add(1, new KeyValuePair<string, object?>("result", result));
        return page;

        async Task<byte[]> LoadAsync(CancellationToken token) =>
            JsonSerializer.SerializeToUtf8Bytes(
                await jobs.ListOpenAsync(tradeId, cursor, token),
                jsonOptions.Value.SerializerOptions
            );
    }
}
