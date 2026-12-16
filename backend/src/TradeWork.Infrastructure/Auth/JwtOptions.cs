using Microsoft.IdentityModel.Tokens;

namespace TradeWork.Infrastructure.Auth;

public sealed class JwtOptions
{
    private const int MinimumKeyBytes = 32;

    public string Issuer { get; init; } = "";
    public string Audience { get; init; } = "";
    public string SigningKey { get; init; } = "";
    public int LifetimeMinutes { get; init; }

    public SymmetricSecurityKey CreateSecurityKey()
    {
        var key = new byte[SigningKey.Length];

        if (
            !Convert.TryFromBase64String(SigningKey, key, out var length)
            || length < MinimumKeyBytes
        )
        {
            throw new InvalidOperationException(
                $"'Jwt:SigningKey' must be a Base64 value of at least {MinimumKeyBytes} bytes."
            );
        }

        return new SymmetricSecurityKey(key[..length]);
    }
}
