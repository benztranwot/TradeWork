using Microsoft.Extensions.Caching.Hybrid;
using Microsoft.Extensions.DependencyInjection;
using StackExchange.Redis;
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
        string? redisConnectionString,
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
        services.AddJobRepository(redisConnectionString);
        services.AddSingleton<IBidRepository, BidRepository>();
        return services;
    }

    private static void AddJobRepository(
        this IServiceCollection services,
        string? redisConnectionString
    )
    {
        if (string.IsNullOrEmpty(redisConnectionString))
        {
            services.AddSingleton<IJobRepository, JobRepository>();
            return;
        }

        var redisOptions = ConfigurationOptions.Parse(redisConnectionString);
        redisOptions.AbortOnConnectFail = false;
        redisOptions.ConnectTimeout = 1000;
        redisOptions.AsyncTimeout = 500;
        redisOptions.BacklogPolicy = BacklogPolicy.FailFast;

        services.AddStackExchangeRedisCache(options =>
            options.ConfigurationOptions = redisOptions
        );
        services.AddHybridCache();
        services.AddSingleton<JobRepository>();
        services.AddSingleton<IJobRepository>(provider => new CachedJobRepository(
            provider.GetRequiredService<JobRepository>(),
            provider.GetRequiredService<HybridCache>()
        ));
    }
}
