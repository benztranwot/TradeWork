using Dapper;
using Npgsql;
using TradeWork.Application.Trades;

namespace TradeWork.Infrastructure.Trades;

public sealed class TradeRepository(NpgsqlDataSource dataSource) : ITradeRepository
{
    public async Task<IReadOnlyList<Trade>> ListAsync(CancellationToken cancellationToken)
    {
        const string sql = "SELECT id, name, slug FROM trades ORDER BY name";

        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);

        var trades = await connection.QueryAsync<Trade>(
            new CommandDefinition(sql, cancellationToken: cancellationToken)
        );
        return trades.AsList();
    }
}
