using TradeWork.Domain.Users;

namespace TradeWork.Application.Users;

public sealed class LoginHandler(
    IUserRepository users,
    IPasswordHasher passwordHasher,
    IAccessTokenIssuer tokenIssuer
)
{
    private readonly string _unknownUserHash = passwordHasher.Hash(Guid.NewGuid().ToString());

    public async Task<LoginResult?> HandleAsync(
        string email,
        string password,
        CancellationToken cancellationToken
    )
    {
        var credentials = await users.FindCredentialsAsync(email, cancellationToken);
        var passwordHash = credentials?.PasswordHash ?? _unknownUserHash;

        if (!passwordHasher.Verify(passwordHash, password) || credentials is null)
        {
            return null;
        }

        return new LoginResult(credentials.User, tokenIssuer.Issue(credentials.User));
    }
}

public sealed class LoginResult(User user, AccessToken token)
{
    public User User { get; } = user;

    public AccessToken Token { get; } = token;
}
