using TradeWork.Domain.Users;

namespace TradeWork.Api.Auth;

public sealed record UserResponse(Guid Id, string Email, string DisplayName, UserRole Role)
{
    public static UserResponse From(User user) =>
        new(user.Id, user.Email, user.DisplayName, user.Role);
}
