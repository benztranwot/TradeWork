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

    public async Task<JobContact?> FindContactAsync(
        Guid jobId,
        Guid userId,
        CancellationToken cancellationToken
    )
    {
        const string sql = """
            SELECT other.display_name AS Name, other.email
            FROM jobs j
            JOIN bids b ON b.job_id = j.id AND b.status = 'Accepted'
            JOIN users other
              ON other.id = CASE WHEN j.client_id = @UserId THEN b.pro_id ELSE j.client_id END
            JOIN users me ON me.id = @UserId
            WHERE j.id = @JobId
              AND @UserId IN (j.client_id, b.pro_id)
              AND (other.is_demo OR NOT me.is_demo)
            """;

        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);

        return await connection.QuerySingleOrDefaultAsync<JobContact>(
            new CommandDefinition(
                sql,
                new { JobId = jobId, UserId = userId },
                cancellationToken: cancellationToken
            )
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

    public async Task<CursorPage<JobSummary>> ListOpenAsync(
        short? tradeId,
        Guid? cursor,
        CancellationToken cancellationToken
    )
    {
        var tradeFilter = tradeId is null ? "" : "AND j.trade_id = @TradeId";
        var cursorFilter = cursor is null
            ? ""
            : """
                AND (j.created_at, j.id) <
                    (SELECT seen.created_at, seen.id FROM jobs seen WHERE seen.id = @Cursor)
                """;
        var sql = $"""
            SELECT {SummaryColumns}
            FROM jobs j
            JOIN trades t ON t.id = j.trade_id
            WHERE j.status = 'Open' {tradeFilter} {cursorFilter}
            ORDER BY j.created_at DESC, j.id DESC
            LIMIT @Limit
            """;

        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);

        var jobs = (
            await connection.QueryAsync<JobSummary>(
                new CommandDefinition(
                    sql,
                    new
                    {
                        TradeId = tradeId,
                        Cursor = cursor,
                        Limit = PageLimits.PageSize + 1,
                    },
                    cancellationToken: cancellationToken
                )
            )
        ).AsList();

        if (jobs.Count <= PageLimits.PageSize)
        {
            return new CursorPage<JobSummary>(jobs, null);
        }

        var items = jobs.GetRange(0, PageLimits.PageSize);
        return new CursorPage<JobSummary>(items, items[^1].Id);
    }
}
