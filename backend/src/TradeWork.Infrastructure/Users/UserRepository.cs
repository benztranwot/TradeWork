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

    public async Task<User?> FindByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        const string sql = """
            SELECT id, email, display_name AS DisplayName, role
            FROM users
            WHERE id = @Id
            """;

        var row = await QueryUserAsync(sql, new { Id = id }, cancellationToken);
        return row?.ToUser();
    }

    public async Task<UserCredentials?> FindCredentialsAsync(
        string email,
        CancellationToken cancellationToken
    )
    {
        const string sql = """
            SELECT id, email, display_name AS DisplayName, role, password_hash AS PasswordHash
            FROM users
            WHERE lower(email) = lower(@Email)
            """;

        var row = await QueryUserAsync(sql, new { Email = email }, cancellationToken);
        return row is null ? null : new UserCredentials(row.ToUser(), row.PasswordHash);
    }

    private async Task<UserRow?> QueryUserAsync(
        string sql,
        object parameters,
        CancellationToken cancellationToken
    )
    {
        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);

        return await connection.QuerySingleOrDefaultAsync<UserRow>(
            new CommandDefinition(sql, parameters, cancellationToken: cancellationToken)
        );
    }

    private sealed class UserRow
    {
        public Guid Id { get; init; }
        public string Email { get; init; } = "";
        public string DisplayName { get; init; } = "";
        public string Role { get; init; } = "";
        public string PasswordHash { get; init; } = "";

        public User ToUser() => new(Id, Email, DisplayName, Enum.Parse<UserRole>(Role));
    }
}
