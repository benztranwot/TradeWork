using Microsoft.Extensions.DependencyInjection;

namespace TradeWork.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        string connectionString
    )
    {
        services.AddNpgsqlDataSource(connectionString);
        return services;
    }
}
