using TradeWork.Domain.Jobs;

namespace TradeWork.Application.Jobs;

public class JobSummary
{
    public Guid Id { get; init; }
    public string Title { get; init; } = "";
    public short TradeId { get; init; }
    public string TradeName { get; init; } = "";
    public int BudgetMin { get; init; }
    public int BudgetMax { get; init; }
    public string Zip { get; init; } = "";
    public JobStatus Status { get; init; }
    public DateTime CreatedAt { get; init; }
}
