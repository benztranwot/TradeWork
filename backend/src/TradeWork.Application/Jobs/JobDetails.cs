namespace TradeWork.Application.Jobs;

public sealed class JobDetails : JobSummary
{
    public string Description { get; init; } = "";
}
