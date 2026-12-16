using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using TradeWork.Api.Auth;
using TradeWork.Api.Health;
using TradeWork.Application.Users;
using TradeWork.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

var connectionString =
    builder.Configuration.GetConnectionString("Postgres")
    ?? throw new InvalidOperationException("Connection string 'Postgres' is not configured.");

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];

builder.Services.AddInfrastructure(connectionString);
builder.Services.AddSingleton<RegisterUserHandler>();

builder.Services.AddProblemDetails();
builder.Services.AddValidation();
builder.Services.Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = false);
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false))
);

builder.Services.AddCors(options =>
    options.AddDefaultPolicy(policy =>
        policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()
    )
);

builder
    .Services.AddHealthChecks()
    .AddCheck<PostgresHealthCheck>(
        "postgres",
        HealthStatus.Unhealthy,
        new[] { "ready" },
        TimeSpan.FromSeconds(3)
    );

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();

app.UseCors();

app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false });

app.MapHealthChecks(
    "/health/ready",
    new HealthCheckOptions
    {
        Predicate = check => check.Tags.Contains("ready"),
        ResponseWriter = HealthResponseWriter.WriteJson,
    }
);

app.MapGet(
    "/version",
    (IConfiguration configuration) =>
        Results.Ok(new { version = configuration["APP_VERSION"] ?? "dev" })
);

app.MapAuthEndpoints();

app.Run();
