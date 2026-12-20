using Dapper;
using Npgsql;
using TradeWork.Application.Idempotency;
using TradeWork.Application.Jobs;
using TradeWork.Application.Paging;
using TradeWork.Domain.Jobs;
using TradeWork.Infrastructure.Idempotency;
using TradeWork.Infrastructure.Paging;

namespace TradeWork.Infrastructure.Jobs;

public sealed class JobRepository(NpgsqlDataSource dataSource) : IJobRepository
{
    private const string SummaryColumns = """
        j.id, j.title, j.trade_id AS TradeId, t.name AS TradeName, j.budget_min AS BudgetMin,
        j.budget_max AS BudgetMax, j.zip, j.status, j.created_at AS CreatedAt
        """;

    public Task<AddResult> TryAddAsync(
        Job job,
        IdempotencyKey? key,
        CancellationToken cancellationToken
    )
    {
        const string sql = """
            INSERT INTO jobs
                (id, client_id, trade_id, title, description, budget_min, budget_max, zip, status)
            SELECT @Id, @ClientId, t.id, @Title, @Description, @BudgetMin, @BudgetMax, @Zip, @Status
            FROM trades t
            WHERE t.id = @TradeId
            """;

        return dataSource.InsertOnceAsync(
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
            job.Id,
            key,
            cancellationToken
        );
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

    public Task<Page<ClientJobSummary>> ListByClientAsync(
        Guid clientId,
        int page,
        CancellationToken cancellationToken
    )
    {
        const string sql = $"""
            SELECT {SummaryColumns},
                   (SELECT count(*)::int FROM bids b WHERE b.job_id = j.id) AS BidCount
            FROM jobs j
            JOIN trades t ON t.id = j.trade_id
            WHERE j.client_id = @ClientId
            ORDER BY j.created_at DESC, j.id DESC
            """;

        return dataSource.QueryPageAsync<ClientJobSummary>(
            sql,
            new { ClientId = clientId },
            page,
            cancellationToken
        );
    }

    public Task<Page<JobSummary>> ListOpenAsync(
        short? tradeId,
        int page,
        CancellationToken cancellationToken
    )
    {
        var tradeFilter = tradeId is null ? "" : "AND j.trade_id = @TradeId";
        var sql = $"""
            SELECT {SummaryColumns}
            FROM jobs j
            JOIN trades t ON t.id = j.trade_id
            WHERE j.status = 'Open' {tradeFilter}
            ORDER BY j.created_at DESC, j.id DESC
            """;

        return dataSource.QueryPageAsync<JobSummary>(
            sql,
            new { TradeId = tradeId },
            page,
            cancellationToken
        );
    }
}
