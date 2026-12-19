using Npgsql;
using TradeWork.Infrastructure.Users;

namespace TradeWork.Migrator;

public static class DemoData
{
    public static async Task SeedAsync(string connectionString, string password)
    {
        var sql = await File.ReadAllTextAsync(
            Path.Combine(AppContext.BaseDirectory, "Demo", "demo_data.sql")
        );

        await using var dataSource = NpgsqlDataSource.Create(connectionString);
        await using var connection = await dataSource.OpenConnectionAsync();
        await using var transaction = await connection.BeginTransactionAsync();
        await using var command = new NpgsqlCommand(sql, connection, transaction);
        command.Parameters.AddWithValue("PasswordHash", new PasswordHasher().Hash(password));
        await command.ExecuteNonQueryAsync();
        await transaction.CommitAsync();
    }
}
