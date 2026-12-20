using Dapper;
using Npgsql;
using TradeWork.Application.Bids;
using TradeWork.Application.Idempotency;
using TradeWork.Application.Paging;
using TradeWork.Domain.Bids;
using TradeWork.Infrastructure.Idempotency;
using TradeWork.Infrastructure.Paging;

namespace TradeWork.Infrastructure.Bids;

public sealed class BidRepository(NpgsqlDataSource dataSource) : IBidRepository
{
    private const string SelectBids = """
        SELECT b.id, b.job_id AS JobId, b.pro_id AS ProId, u.display_name AS ProName, b.amount,
               b.estimated_days AS EstimatedDays, b.message, b.status, b.created_at AS CreatedAt
        FROM bids b
        JOIN users u ON u.id = b.pro_id
        """;

    public Task<AddResult> TryAddAsync(
        Bid bid,
        IdempotencyKey? key,
        CancellationToken cancellationToken
    )
    {
        const string sql = """
            INSERT INTO bids (id, job_id, pro_id, amount, estimated_days, message, status)
            SELECT @Id, j.id, @ProId, @Amount, @EstimatedDays, @Message, @Status
            FROM jobs j
            WHERE j.id = @JobId AND j.status = 'Open'
            FOR SHARE
            ON CONFLICT (job_id, pro_id) DO NOTHING
            """;

        return dataSource.InsertOnceAsync(
            sql,
            new
            {
                bid.Id,
                bid.JobId,
                bid.ProId,
                bid.Amount,
                bid.EstimatedDays,
                bid.Message,
                Status = bid.Status.ToString(),
            },
            bid.Id,
            key,
            cancellationToken
        );
    }

    public async Task<IReadOnlyList<BidDetails>> ListByJobAsync(
        Guid jobId,
        CancellationToken cancellationToken
    )
    {
        const string sql = $"""
            {SelectBids}
            WHERE b.job_id = @JobId
            ORDER BY b.created_at, b.id
            """;

        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);

        var bids = await connection.QueryAsync<BidDetails>(
            new CommandDefinition(sql, new { JobId = jobId }, cancellationToken: cancellationToken)
        );

        return bids.AsList();
    }

    public Task<Page<ProBidSummary>> ListByProAsync(
        Guid proId,
        int page,
        CancellationToken cancellationToken
    )
    {
        const string sql = """
            SELECT b.id, b.job_id AS JobId, j.title AS JobTitle, t.name AS TradeName, j.zip,
                   b.amount, b.estimated_days AS EstimatedDays, b.status, b.created_at AS CreatedAt
            FROM bids b
            JOIN jobs j ON j.id = b.job_id
            JOIN trades t ON t.id = j.trade_id
            WHERE b.pro_id = @ProId
            ORDER BY array_position(ARRAY['Accepted', 'Pending', 'Declined'], b.status),
                     b.created_at DESC, b.id DESC
            """;

        return dataSource.QueryPageAsync<ProBidSummary>(
            sql,
            new { ProId = proId },
            page,
            cancellationToken
        );
    }

    public async Task<BidDetails?> FindByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        const string sql = $"""
            {SelectBids}
            WHERE b.id = @Id
            """;

        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);

        return await connection.QuerySingleOrDefaultAsync<BidDetails>(
            new CommandDefinition(sql, new { Id = id }, cancellationToken: cancellationToken)
        );
    }

    public async Task<BidDetails?> FindByJobAndProAsync(
        Guid jobId,
        Guid proId,
        CancellationToken cancellationToken
    )
    {
        const string sql = $"""
            {SelectBids}
            WHERE b.job_id = @JobId AND b.pro_id = @ProId
            """;

        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);

        return await connection.QuerySingleOrDefaultAsync<BidDetails>(
            new CommandDefinition(
                sql,
                new { JobId = jobId, ProId = proId },
                cancellationToken: cancellationToken
            )
        );
    }

    public async Task AcceptIfJobOpenAsync(
        Guid jobId,
        Guid bidId,
        CancellationToken cancellationToken
    )
    {
        const string awardJob = """
            UPDATE jobs
            SET status = 'Awarded'
            WHERE id = @JobId AND status = 'Open'
            """;

        const string decideBids = """
            UPDATE bids
            SET status = CASE WHEN id = @BidId THEN 'Accepted' ELSE 'Declined' END
            WHERE job_id = @JobId
            """;

        var parameters = new { JobId = jobId, BidId = bidId };

        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);

        var awarded = await connection.ExecuteAsync(
            new CommandDefinition(
                awardJob,
                parameters,
                transaction,
                cancellationToken: cancellationToken
            )
        );
        if (awarded == 0)
        {
            return;
        }

        await connection.ExecuteAsync(
            new CommandDefinition(
                decideBids,
                parameters,
                transaction,
                cancellationToken: cancellationToken
            )
        );
        await transaction.CommitAsync(cancellationToken);
    }
}
