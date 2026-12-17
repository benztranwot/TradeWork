using Dapper;
using Npgsql;
using TradeWork.Application.Jobs;
using TradeWork.Domain.Jobs;

namespace TradeWork.Infrastructure.Jobs;

public sealed class JobRepository(NpgsqlDataSource dataSource) : IJobRepository
{
    private const int PageSize = 20;

    private const string SummaryColumns = """
        j.id, j.title, j.trade_id AS TradeId, t.name AS TradeName, j.budget_min AS BudgetMin,
        j.budget_max AS BudgetMax, j.zip, j.status, j.created_at AS CreatedAt
        """;

    public async Task<bool> TryAddAsync(Job job, CancellationToken cancellationToken)
    {
        const string sql = """
            INSERT INTO jobs
                (id, client_id, trade_id, title, description, budget_min, budget_max, zip, status)
            SELECT @Id, @ClientId, t.id, @Title, @Description, @BudgetMin, @BudgetMax, @Zip, @Status
            FROM trades t
            WHERE t.id = @TradeId
            """;

        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);

        var rows = await connection.ExecuteAsync(
            new CommandDefinition(
                sql,
                new
                {
                    job.Id,
                    job.ClientId,
                    job.TradeId,
                    job.Title,
                    job.Description,
                    job.BudgetMin,
                    job.BudgetMax,
                    job.Zip,
                    Status = job.Status.ToString(),
                },
                cancellationToken: cancellationToken
            )
        );

        return rows == 1;
    }

    public async Task<JobDetails?> FindByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        const string sql = $"""
            SELECT {SummaryColumns}, j.client_id AS ClientId, j.description
            FROM jobs j
            JOIN trades t ON t.id = j.trade_id
            WHERE j.id = @Id
            """;

        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);

        return await connection.QuerySingleOrDefaultAsync<JobDetails>(
            new CommandDefinition(sql, new { Id = id }, cancellationToken: cancellationToken)
        );
    }

    public Task<JobPage> ListByClientAsync(
        Guid clientId,
        int page,
        CancellationToken cancellationToken
    ) => ListAsync("j.client_id = @ClientId", new { ClientId = clientId }, page, cancellationToken);

    public Task<JobPage> ListOpenAsync(
        short? tradeId,
        int page,
        CancellationToken cancellationToken
    ) =>
        tradeId is null
            ? ListAsync("j.status = 'Open'", new { }, page, cancellationToken)
            : ListAsync(
                "j.status = 'Open' AND j.trade_id = @TradeId",
                new { TradeId = tradeId },
                page,
                cancellationToken
            );

    private async Task<JobPage> ListAsync(
        string filter,
        object filterValues,
        int page,
        CancellationToken cancellationToken
    )
    {
        var sql = $"""
            SELECT {SummaryColumns}
            FROM jobs j
            JOIN trades t ON t.id = j.trade_id
            WHERE {filter}
            ORDER BY j.created_at DESC, j.id DESC
            LIMIT @Limit OFFSET @Offset
            """;

        var parameters = new DynamicParameters(filterValues);
        parameters.Add("Limit", PageSize + 1);
        parameters.Add("Offset", (page - 1) * PageSize);

        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);

        var rows = (
            await connection.QueryAsync<JobSummary>(
                new CommandDefinition(sql, parameters, cancellationToken: cancellationToken)
            )
        ).AsList();

        return rows.Count > PageSize
            ? new JobPage(rows.GetRange(0, PageSize), page + 1)
            : new JobPage(rows, null);
    }
}
