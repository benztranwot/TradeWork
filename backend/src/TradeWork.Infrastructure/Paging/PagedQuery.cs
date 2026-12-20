using Dapper;
using Npgsql;
using TradeWork.Application.Paging;

namespace TradeWork.Infrastructure.Paging;

internal static class PagedQuery
{
    private const int PageSize = 20;

    public static async Task<Page<T>> QueryPageAsync<T>(
        this NpgsqlDataSource dataSource,
        string sql,
        object values,
        int page,
        CancellationToken cancellationToken
    )
    {
        var parameters = new DynamicParameters(values);
        parameters.Add("Limit", PageSize + 1);
        parameters.Add("Offset", (page - 1) * PageSize);

        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);

        var rows = (
            await connection.QueryAsync<T>(
                new CommandDefinition(
                    $"{sql} LIMIT @Limit OFFSET @Offset",
                    parameters,
                    cancellationToken: cancellationToken
                )
            )
        ).AsList();

        return rows.Count > PageSize && page < PageLimits.MaxPage
            ? new Page<T>(rows.GetRange(0, PageSize), page + 1)
            : new Page<T>(rows, null);
    }
}
