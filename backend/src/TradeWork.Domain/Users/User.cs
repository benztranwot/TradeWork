namespace TradeWork.Domain.Users;

public sealed record User(Guid Id, string Email, string DisplayName, UserRole Role);
