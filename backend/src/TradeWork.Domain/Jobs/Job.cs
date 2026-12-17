namespace TradeWork.Domain.Jobs;

public sealed record Job(
    Guid Id,
    Guid ClientId,
    short TradeId,
    string Title,
    string Description,
    int BudgetMin,
    int BudgetMax,
    string Zip,
    JobStatus Status
);
