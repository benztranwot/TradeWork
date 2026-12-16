using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using TradeWork.Application.Users;
using TradeWork.Domain.Users;

namespace TradeWork.Infrastructure.Auth;

public sealed class JwtTokenIssuer(JwtOptions options, TimeProvider timeProvider)
    : IAccessTokenIssuer
{
    private readonly JsonWebTokenHandler _handler = new();

    private readonly SigningCredentials _credentials = new(
        options.CreateSecurityKey(),
        SecurityAlgorithms.HmacSha256
    );

    public AccessToken Issue(User user)
    {
        var now = timeProvider.GetUtcNow();
        var expiresAt = now.AddMinutes(options.LifetimeMinutes);

        var token = _handler.CreateToken(
            new SecurityTokenDescriptor
            {
                Issuer = options.Issuer,
                Audience = options.Audience,
                IssuedAt = now.UtcDateTime,
                NotBefore = now.UtcDateTime,
                Expires = expiresAt.UtcDateTime,
                Claims = new Dictionary<string, object>
                {
                    ["sub"] = user.Id.ToString(),
                    ["role"] = user.Role.ToString(),
                },
                SigningCredentials = _credentials,
            }
        );

        return new AccessToken(token, expiresAt);
    }
}
