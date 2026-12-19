namespace TradeWork.Application.Idempotency;

public enum AddOutcome
{
    Added,
    Replayed,
    Rejected,
    KeyReused,
}

public sealed record AddResult(AddOutcome Outcome, Guid ResourceId = default);
