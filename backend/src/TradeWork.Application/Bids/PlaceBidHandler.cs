using TradeWork.Application.Jobs;
using TradeWork.Domain.Bids;
using TradeWork.Domain.Jobs;

namespace TradeWork.Application.Bids;

public sealed class PlaceBidHandler(IJobRepository jobs, IBidRepository bids)
{
    public async Task<PlaceBidResult> HandleAsync(
        Guid jobId,
        Guid proId,
        int amount,
        int estimatedDays,
        string message,
        CancellationToken cancellationToken
    )
    {
        var job = await jobs.FindByIdAsync(jobId, cancellationToken);
        if (job is null)
        {
            return new PlaceBidResult(PlaceBidOutcome.JobNotFound);
        }

        if (job.Status != JobStatus.Open)
        {
            return new PlaceBidResult(PlaceBidOutcome.JobNotOpen);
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

        if (!await bids.TryAddAsync(bid, cancellationToken))
        {
            return new PlaceBidResult(PlaceBidOutcome.AlreadyBid);
        }

        return new PlaceBidResult(
            PlaceBidOutcome.Placed,
            await bids.FindByJobAndProAsync(jobId, proId, cancellationToken)
        );
    }
}
