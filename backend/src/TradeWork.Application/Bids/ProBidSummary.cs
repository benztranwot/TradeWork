using TradeWork.Domain.Bids;

namespace TradeWork.Application.Bids;

public sealed class ProBidSummary
{
    public Guid Id { get; init; }
    public Guid JobId { get; init; }
    public string JobTitle { get; init; } = "";
    public string TradeName { get; init; } = "";
    public string Zip { get; init; } = "";
    public int Amount { get; init; }
    public int EstimatedDays { get; init; }
    public BidStatus Status { get; init; }
    public DateTime CreatedAt { get; init; }
}
