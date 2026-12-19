using Microsoft.Extensions.Configuration;
using TradeWork.Migrator;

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

var result = DatabaseMigrator.Run(connectionString);

if (!result.Successful)
{
    Console.Error.WriteLine(result.Error);
    return 1;
}

Console.WriteLine("Database is up to date.");

if (configuration["DemoPassword"] is { Length: > 0 } demoPassword)
{
    Console.WriteLine(
        await DemoData.SeedAsync(connectionString, demoPassword) switch
        {
            DemoDataResult.InvalidPassword =>
                "Demo data skipped: DemoPassword must have 12 to 128 characters.",
            DemoDataResult.EmailTaken =>
                "Demo data skipped: another account already uses a demo email.",
            _ => "Demo data is ready.",
        }
    );
}

return 0;
