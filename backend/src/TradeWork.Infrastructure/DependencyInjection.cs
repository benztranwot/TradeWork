using Microsoft.Extensions.DependencyInjection;
using TradeWork.Application.Bids;
using TradeWork.Application.Jobs;
using TradeWork.Application.Trades;
using TradeWork.Application.Users;
using TradeWork.Infrastructure.Auth;
using TradeWork.Infrastructure.Bids;
using TradeWork.Infrastructure.Jobs;
using TradeWork.Infrastructure.Trades;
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
        services.AddSingleton<ITradeRepository, TradeRepository>();
        services.AddSingleton<IJobRepository, JobRepository>();
        services.AddSingleton<IBidRepository, BidRepository>();
        return services;
    }
}
