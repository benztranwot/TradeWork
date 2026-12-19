using TradeWork.Domain.Bids;

namespace TradeWork.Application.Bids;

public interface IBidRepository
{
    Task<bool> TryAddAsync(Bid bid, CancellationToken cancellationToken);

    Task<IReadOnlyList<BidDetails>> ListByJobAsync(Guid jobId, CancellationToken cancellationToken);

    Task<BidDetails?> FindByIdAsync(Guid id, CancellationToken cancellationToken);

    Task<BidDetails?> FindByJobAndProAsync(
        Guid jobId,
        Guid proId,
        CancellationToken cancellationToken
    );

    Task AcceptIfJobOpenAsync(Guid jobId, Guid bidId, CancellationToken cancellationToken);
}
