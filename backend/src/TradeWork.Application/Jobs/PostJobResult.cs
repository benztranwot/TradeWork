namespace TradeWork.Application.Jobs;

public enum PostJobOutcome
{
    Posted,
    UnknownTrade,
    KeyReused,
}

public sealed record PostJobResult(PostJobOutcome Outcome, JobDetails? Job = null);
