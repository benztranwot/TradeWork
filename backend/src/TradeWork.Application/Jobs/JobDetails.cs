namespace TradeWork.Application.Jobs;

public sealed class JobDetails : JobSummary
{
    public Guid ClientId { get; init; }
    public string Description { get; init; } = "";
}
