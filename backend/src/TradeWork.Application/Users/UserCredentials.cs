using TradeWork.Domain.Users;

namespace TradeWork.Application.Users;

public sealed class UserCredentials(User user, string passwordHash)
{
    public User User { get; } = user;

    public string PasswordHash { get; } = passwordHash;
}
