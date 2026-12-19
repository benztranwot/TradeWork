namespace TradeWork.Application.Bids;

public enum PlaceBidOutcome
{
    Placed,
    JobNotFound,
    JobNotOpen,
    AlreadyBid,
    KeyReused,
}

public sealed record PlaceBidResult(PlaceBidOutcome Outcome, BidDetails? Bid = null);
