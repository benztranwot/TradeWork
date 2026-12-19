using TradeWork.Application.Jobs;
using TradeWork.Domain.Bids;

namespace TradeWork.Application.Bids;

public sealed class AcceptBidHandler(IJobRepository jobs, IBidRepository bids)
{
    public async Task<AcceptBidResult> HandleAsync(
        Guid jobId,
        Guid bidId,
        Guid clientId,
        CancellationToken cancellationToken
    )
    {
        var job = await jobs.FindByIdAsync(jobId, cancellationToken);
        if (job is null || job.ClientId != clientId)
        {
            return new AcceptBidResult(AcceptBidOutcome.NotFound);
        }

        var bid = await bids.FindByIdAsync(bidId, cancellationToken);
        if (bid is null || bid.JobId != jobId)
        {
            return new AcceptBidResult(AcceptBidOutcome.NotFound);
        }

        await bids.AcceptIfJobOpenAsync(jobId, bidId, cancellationToken);

        var decided = await bids.FindByIdAsync(bidId, cancellationToken);
        return decided?.Status == BidStatus.Accepted
            ? new AcceptBidResult(AcceptBidOutcome.Accepted, decided)
            : new AcceptBidResult(AcceptBidOutcome.JobAlreadyAwarded);
    }
}
