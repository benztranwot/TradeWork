using TradeWork.Domain.Users;

namespace TradeWork.Application.Users;

public sealed class RegisterUserHandler(IUserRepository users, IPasswordHasher passwordHasher)
{
    public async Task<User?> HandleAsync(
        string email,
        string password,
        string displayName,
        UserRole role,
        CancellationToken cancellationToken
    )
    {
        var user = new User(Guid.CreateVersion7(), email, displayName.Trim(), role);
        var passwordHash = passwordHasher.Hash(password);

        var added = await users.TryAddAsync(user, passwordHash, cancellationToken);
        return added ? user : null;
    }
}
