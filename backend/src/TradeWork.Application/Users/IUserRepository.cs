using TradeWork.Domain.Users;

namespace TradeWork.Application.Users;

public interface IUserRepository
{
    Task<bool> TryAddAsync(User user, string passwordHash, CancellationToken cancellationToken);
}
