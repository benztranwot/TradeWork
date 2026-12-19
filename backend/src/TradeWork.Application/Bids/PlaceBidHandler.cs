using TradeWork.Application.Idempotency;
using TradeWork.Application.Jobs;
using TradeWork.Domain.Bids;

namespace TradeWork.Application.Bids;

public sealed class PlaceBidHandler(IJobRepository jobs, IBidRepository bids)
{
    public async Task<PlaceBidResult> HandleAsync(
        Guid jobId,
        Guid proId,
        int amount,
        int estimatedDays,
        string message,
        IdempotencyKey? key,
        CancellationToken cancellationToken
    )
    {
        if (await jobs.FindByIdAsync(jobId, cancellationToken) is null)
        {
            return new PlaceBidResult(PlaceBidOutcome.JobNotFound);
        }

        var bid = new Bid(
            Guid.CreateVersion7(),
            jobId,
            proId,
            amount,
            estimatedDays,
            message.Trim(),
            BidStatus.Pending
        );

        var result = await bids.TryAddAsync(bid, key, cancellationToken);
        if (result.Outcome == AddOutcome.KeyReused)
        {
            return new PlaceBidResult(PlaceBidOutcome.KeyReused);
        }

        var saved = await bids.FindByJobAndProAsync(jobId, proId, cancellationToken);
        if (saved is null)
        {
            return new PlaceBidResult(PlaceBidOutcome.JobNotOpen);
        }

        return result.Outcome == AddOutcome.Rejected
            ? new PlaceBidResult(PlaceBidOutcome.AlreadyBid)
            : new PlaceBidResult(PlaceBidOutcome.Placed, saved);
    }
}
