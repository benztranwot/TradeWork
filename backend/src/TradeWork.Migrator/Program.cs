using DbUp;
using Microsoft.Extensions.Configuration;

var configuration = new ConfigurationBuilder()
    .AddUserSecrets<Program>(optional: true)
    .AddEnvironmentVariables()
    .Build();

var connectionString = configuration.GetConnectionString("Postgres");

if (string.IsNullOrWhiteSpace(connectionString))
{
    Console.Error.WriteLine("Connection string 'Postgres' is not configured.");
    return 1;
}

EnsureDatabase.For.PostgresqlDatabase(connectionString);

var upgrader = DeployChanges
    .To.PostgresqlDatabase(connectionString)
    .WithScriptsFromFileSystem(Path.Combine(AppContext.BaseDirectory, "Migrations"))
    .WithTransactionPerScript()
    .LogToConsole()
    .Build();

var result = upgrader.PerformUpgrade();

if (!result.Successful)
{
    Console.Error.WriteLine(result.Error);
    return 1;
}

Console.WriteLine("Database is up to date.");
return 0;
