using Npgsql;
using TradeWork.Infrastructure.Users;

namespace TradeWork.Migrator;

public enum DemoDataResult
{
    Ready,
    InvalidPassword,
    EmailTaken,
}

public static class DemoData
{
    public static async Task<DemoDataResult> SeedAsync(string connectionString, string password)
    {
        if (password.Length is < 12 or > 128)
        {
            return DemoDataResult.InvalidPassword;
        }

        var sql = await File.ReadAllTextAsync(
            Path.Combine(AppContext.BaseDirectory, "Demo", "demo_data.sql")
        );

        await using var dataSource = NpgsqlDataSource.Create(connectionString);
        await using var connection = await dataSource.OpenConnectionAsync();
        await using var transaction = await connection.BeginTransactionAsync();
        await using var command = new NpgsqlCommand(sql, connection, transaction);
        command.Parameters.AddWithValue("PasswordHash", new PasswordHasher().Hash(password));

        try
        {
            await command.ExecuteNonQueryAsync();
        }
        catch (PostgresException exception) when (exception.ConstraintName == "users_email_unique")
        {
            return DemoDataResult.EmailTaken;
        }

        await transaction.CommitAsync();
        return DemoDataResult.Ready;
    }
}
