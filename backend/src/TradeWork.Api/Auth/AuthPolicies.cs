using TradeWork.Domain.Users;

namespace TradeWork.Api.Auth;

public static class AuthPolicies
{
    public const string Client = "client";
    public const string Pro = "pro";

    public static void AddRolePolicies(this IServiceCollection services)
    {
        services
            .AddAuthorizationBuilder()
            .AddPolicy(Client, policy => policy.RequireRole(nameof(UserRole.Client)))
            .AddPolicy(Pro, policy => policy.RequireRole(nameof(UserRole.Pro)));
    }
}
