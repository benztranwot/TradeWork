using TradeWork.Domain.Users;

namespace TradeWork.Application.Users;

public interface IAccessTokenIssuer
{
    AccessToken Issue(User user);
}

public sealed class AccessToken(string value, DateTimeOffset expiresAt)
{
    public string Value { get; } = value;

    public DateTimeOffset ExpiresAt { get; } = expiresAt;
}
