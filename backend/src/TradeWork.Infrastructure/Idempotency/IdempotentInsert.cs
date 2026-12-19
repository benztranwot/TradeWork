using Dapper;
using Npgsql;
using TradeWork.Application.Idempotency;

namespace TradeWork.Infrastructure.Idempotency;

internal static class IdempotentInsert
{
    private const string DeleteExpiredKeys = """
        DELETE FROM idempotency_keys
        WHERE user_id = @UserId AND created_at < now() - interval '24 hours'
        """;

    private const string ClaimKey = """
        INSERT INTO idempotency_keys (user_id, key, request_hash, resource_id)
        VALUES (@UserId, @Value, @RequestHash, @ResourceId)
        ON CONFLICT (user_id, key) DO NOTHING
        """;

    private const string FindKey = """
        SELECT request_hash AS RequestHash, resource_id AS ResourceId
        FROM idempotency_keys
        WHERE user_id = @UserId AND key = @Value
        """;

    public static async Task<AddResult> InsertOnceAsync(
        this NpgsqlDataSource dataSource,
        string insertSql,
        object values,
        Guid resourceId,
        IdempotencyKey? key,
        CancellationToken cancellationToken
    )
    {
        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);

        CommandDefinition Command(string sql, object parameters) =>
            new(sql, parameters, transaction, cancellationToken: cancellationToken);

        if (key is not null)
        {
            var keyValues = new
            {
                key.UserId,
                key.Value,
                key.RequestHash,
                ResourceId = resourceId,
            };

            await connection.ExecuteAsync(Command(DeleteExpiredKeys, keyValues));

            while (await connection.ExecuteAsync(Command(ClaimKey, keyValues)) == 0)
            {
                var earlier = await connection.QuerySingleOrDefaultAsync<EarlierRequest>(
                    Command(FindKey, keyValues)
                );
                if (earlier is not null)
                {
                    return earlier.RequestHash == key.RequestHash
                        ? new AddResult(AddOutcome.Replayed, earlier.ResourceId)
                        : new AddResult(AddOutcome.KeyReused);
                }
            }
        }

        if (await connection.ExecuteAsync(Command(insertSql, values)) == 0)
        {
            return new AddResult(AddOutcome.Rejected);
        }

        await transaction.CommitAsync(cancellationToken);
        return new AddResult(AddOutcome.Added, resourceId);
    }

    private sealed record EarlierRequest(string RequestHash, Guid ResourceId);
}
