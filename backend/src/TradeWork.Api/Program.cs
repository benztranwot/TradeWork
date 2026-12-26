using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Prometheus;
using TradeWork.Api.Auth;
using TradeWork.Api.Bids;
using TradeWork.Api.Health;
using TradeWork.Api.Jobs;
using TradeWork.Api.RateLimiting;
using TradeWork.Api.Trades;
using TradeWork.Application.Bids;
using TradeWork.Application.Jobs;
using TradeWork.Application.Users;
using TradeWork.Infrastructure;
using TradeWork.Infrastructure.Auth;

var builder = WebApplication.CreateBuilder(args);

var connectionString =
    builder.Configuration.GetConnectionString("Postgres")
    ?? throw new InvalidOperationException("Connection string 'Postgres' is not configured.");

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];

var jwtOptions = builder.Configuration.GetSection("Jwt").Get<JwtOptions>() ?? new JwtOptions();

builder.Services.AddInfrastructure(
    connectionString,
    builder.Configuration.GetConnectionString("Redis"),
    jwtOptions
);
builder.Services.AddSingleton<RegisterUserHandler>();
builder.Services.AddSingleton<LoginHandler>();
builder.Services.AddSingleton<PostJobHandler>();
builder.Services.AddSingleton<JobFeed>();
builder.Services.AddSingleton<PlaceBidHandler>();
builder.Services.AddSingleton<AcceptBidHandler>();
builder.Services.AddJwtAuthentication(jwtOptions);
builder.Services.AddRateLimits(builder.Configuration);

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

if (builder.Configuration.GetValue<ushort?>("MetricsPort") is { } metricsPort)
{
    builder.Services.AddMetricServer(options => options.Port = metricsPort);
}

var app = builder.Build();

if (app.Configuration["ClientIpHeader"] is { Length: > 0 } clientIpHeader)
{
    app.UseClientIpHeader(clientIpHeader);
}

app.Use(
    (context, next) =>
    {
        context.Response.OnStarting(() =>
        {
            context.Response.Headers.XContentTypeOptions = "nosniff";
            return Task.CompletedTask;
        });
        return next(context);
    }
);

app.UseHttpMetrics();
app.UseExceptionHandler();
app.UseStatusCodePages();

app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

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
app.MapTradeEndpoints();
app.MapJobEndpoints();
app.MapBidEndpoints();

app.Run();
