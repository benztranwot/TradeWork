using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using TradeWork.Application.Users;

namespace TradeWork.Infrastructure.Users;

public sealed class PasswordHasher : IPasswordHasher
{
    private static readonly object NoUser = new();

    private readonly PasswordHasher<object> _hasher = new(
        Options.Create(new PasswordHasherOptions { IterationCount = 210_000 })
    );

    public string Hash(string password) => _hasher.HashPassword(NoUser, password);

    public bool Verify(string passwordHash, string password) =>
        _hasher.VerifyHashedPassword(NoUser, passwordHash, password)
        != PasswordVerificationResult.Failed;
}
