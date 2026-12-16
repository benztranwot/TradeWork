using Microsoft.Extensions.DependencyInjection;
using TradeWork.Application.Users;
using TradeWork.Infrastructure.Users;

namespace TradeWork.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        string connectionString
    )
    {
        services.AddNpgsqlDataSource(connectionString);
        services.AddSingleton<IPasswordHasher, PasswordHasher>();
        services.AddSingleton<IUserRepository, UserRepository>();
        return services;
    }
}
