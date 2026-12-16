using Dapper;
using Npgsql;
using TradeWork.Application.Users;
using TradeWork.Domain.Users;

namespace TradeWork.Infrastructure.Users;

public sealed class UserRepository(NpgsqlDataSource dataSource) : IUserRepository
{
    public async Task<bool> TryAddAsync(
        User user,
        string passwordHash,
        CancellationToken cancellationToken
    )
    {
        const string sql = """
            INSERT INTO users (id, email, password_hash, role, display_name)
            VALUES (@Id, @Email, @PasswordHash, @Role, @DisplayName)
            ON CONFLICT (lower(email)) DO NOTHING
            """;

        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);

        var rows = await connection.ExecuteAsync(
            new CommandDefinition(
                sql,
                new
                {
                    user.Id,
                    user.Email,
                    PasswordHash = passwordHash,
                    Role = user.Role.ToString(),
                    user.DisplayName,
                },
                cancellationToken: cancellationToken
            )
        );

        return rows == 1;
    }
}
