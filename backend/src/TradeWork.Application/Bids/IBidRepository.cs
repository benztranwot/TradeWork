using TradeWork.Application.Idempotency;
using TradeWork.Application.Paging;
using TradeWork.Domain.Bids;

namespace TradeWork.Application.Bids;

public interface IBidRepository
{
    Task<AddResult> TryAddAsync(Bid bid, IdempotencyKey? key, CancellationToken cancellationToken);

    Task<IReadOnlyList<BidDetails>> ListByJobAsync(Guid jobId, CancellationToken cancellationToken);

    Task<Page<ProBidSummary>> ListByProAsync(
        Guid proId,
        int page,
        CancellationToken cancellationToken
    );

    Task<BidDetails?> FindByIdAsync(Guid id, CancellationToken cancellationToken);

    Task<BidDetails?> FindByJobAndProAsync(
        Guid jobId,
        Guid proId,
        CancellationToken cancellationToken
    );

    Task AcceptIfJobOpenAsync(Guid jobId, Guid bidId, CancellationToken cancellationToken);
}
