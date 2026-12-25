using System.Diagnostics.Metrics;
using Microsoft.Extensions.Caching.Hybrid;
using TradeWork.Application.Idempotency;
using TradeWork.Application.Jobs;
using TradeWork.Application.Paging;
using TradeWork.Domain.Jobs;

namespace TradeWork.Infrastructure.Jobs;

public sealed class CachedJobRepository(IJobRepository jobs, HybridCache cache) : IJobRepository
{
    private static readonly Meter Meter = new("TradeWork");

    private static readonly Counter<long> FeedLookups = Meter.CreateCounter<long>(
        "feed_cache_lookups",
        description: "Job feed requests. A miss ran its own database query."
    );

    private static readonly HybridCacheEntryOptions FeedOptions = new()
    {
        Expiration = TimeSpan.FromSeconds(5),
        Flags = HybridCacheEntryFlags.DisableLocalCache,
    };

    public async Task<CursorPage<JobSummary>> ListOpenAsync(
        short? tradeId,
        Guid? cursor,
        CancellationToken cancellationToken
    )
    {
        var result = "hit";
        var page = await cache.GetOrCreateAsync(
            $"feed:{tradeId}:{cursor}",
            async token =>
            {
                result = "miss";
                return await jobs.ListOpenAsync(tradeId, cursor, token);
            },
            FeedOptions,
            cancellationToken: cancellationToken
        );

        FeedLookups.Add(1, new KeyValuePair<string, object?>("result", result));
        return page;
    }

    public Task<AddResult> TryAddAsync(
        Job job,
        IdempotencyKey? key,
        CancellationToken cancellationToken
    ) => jobs.TryAddAsync(job, key, cancellationToken);

    public Task<JobDetails?> FindByIdAsync(Guid id, CancellationToken cancellationToken) =>
        jobs.FindByIdAsync(id, cancellationToken);

    public Task<JobContact?> FindContactAsync(
        Guid jobId,
        Guid userId,
        CancellationToken cancellationToken
    ) => jobs.FindContactAsync(jobId, userId, cancellationToken);

    public Task<Page<ClientJobSummary>> ListByClientAsync(
        Guid clientId,
        int page,
        CancellationToken cancellationToken
    ) => jobs.ListByClientAsync(clientId, page, cancellationToken);
}
