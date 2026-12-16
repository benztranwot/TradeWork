using Microsoft.Extensions.DependencyInjection;
using TradeWork.Application.Users;
using TradeWork.Infrastructure.Auth;
using TradeWork.Infrastructure.Users;

namespace TradeWork.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        string connectionString,
        JwtOptions jwtOptions
    )
    {
        services.AddNpgsqlDataSource(connectionString);
        services.AddSingleton(TimeProvider.System);
        services.AddSingleton(jwtOptions);
        services.AddSingleton<IAccessTokenIssuer, JwtTokenIssuer>();
        services.AddSingleton<IPasswordHasher, PasswordHasher>();
        services.AddSingleton<IUserRepository, UserRepository>();
        return services;
    }
}
