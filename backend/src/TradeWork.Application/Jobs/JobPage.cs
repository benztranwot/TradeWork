namespace TradeWork.Application.Jobs;

public sealed record JobPage(IReadOnlyList<JobSummary> Items, int? NextPage);
