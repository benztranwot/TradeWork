using TradeWork.Domain.Bids;

namespace TradeWork.Application.Bids;

public sealed class BidDetails
{
    public Guid Id { get; init; }
    public Guid JobId { get; init; }
    public Guid ProId { get; init; }
    public string ProName { get; init; } = "";
    public int Amount { get; init; }
    public int EstimatedDays { get; init; }
    public string Message { get; init; } = "";
    public BidStatus Status { get; init; }
    public DateTime CreatedAt { get; init; }
}
