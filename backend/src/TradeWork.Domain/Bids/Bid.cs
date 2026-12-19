namespace TradeWork.Domain.Bids;

public sealed record Bid(
    Guid Id,
    Guid JobId,
    Guid ProId,
    int Amount,
    int EstimatedDays,
    string Message,
    BidStatus Status
);
