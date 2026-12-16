using TradeWork.Domain.Users;

namespace TradeWork.Api.Auth;

public sealed record UserResponse(Guid Id, string Email, string DisplayName, UserRole Role);
