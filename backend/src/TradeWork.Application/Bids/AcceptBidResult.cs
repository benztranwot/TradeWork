namespace TradeWork.Application.Bids;

public enum AcceptBidOutcome
{
    Accepted,
    NotFound,
    JobAlreadyAwarded,
}

public sealed record AcceptBidResult(AcceptBidOutcome Outcome, BidDetails? Bid = null);
