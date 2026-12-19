namespace TradeWork.Application.Idempotency;

public sealed record IdempotencyKey(Guid UserId, Guid Value, string RequestHash);
