using DbUp;
using DbUp.Engine;

namespace TradeWork.Migrator;

public static class DatabaseMigrator
{
    public static DatabaseUpgradeResult Run(string connectionString)
    {
        EnsureDatabase.For.PostgresqlDatabase(connectionString);

        return DeployChanges
            .To.PostgresqlDatabase(connectionString)
            .WithScriptsFromFileSystem(Path.Combine(AppContext.BaseDirectory, "Migrations"))
            .WithTransactionPerScript()
            .LogToConsole()
            .Build()
            .PerformUpgrade();
    }
}
