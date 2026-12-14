using DbUp;

var connectionString =
    Environment.GetEnvironmentVariable("ConnectionStrings__Postgres")
    ?? "Host=localhost;Port=5433;Database=tradework;Username=tradework;Password=tradework_dev";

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
