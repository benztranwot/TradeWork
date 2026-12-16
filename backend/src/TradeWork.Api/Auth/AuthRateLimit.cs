using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.HttpOverrides;

namespace TradeWork.Api.Auth;

public static class AuthRateLimit
{
    public const string PolicyName = "auth";

    public static void AddAuthRateLimit(this IServiceCollection services, int requestsPerMinute)
    {
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

            options.OnRejected = (context, _) =>
            {
                if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
                {
                    var seconds = (int)Math.Ceiling(retryAfter.TotalSeconds);
                    context.HttpContext.Response.Headers.RetryAfter = seconds.ToString(
                        CultureInfo.InvariantCulture
                    );
                }
                return ValueTask.CompletedTask;
            };

            options.AddPolicy(
                PolicyName,
                context =>
                    RateLimitPartition.GetFixedWindowLimiter(
                        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                        _ => new FixedWindowRateLimiterOptions
                        {
                            PermitLimit = requestsPerMinute,
                            Window = TimeSpan.FromMinutes(1),
                        }
                    )
            );
        });
    }

    public static void UseClientIpHeader(this IApplicationBuilder app, string headerName)
    {
        var options = new ForwardedHeadersOptions
        {
            ForwardedHeaders = ForwardedHeaders.XForwardedFor,
            ForwardedForHeaderName = headerName,
        };
        options.KnownProxies.Clear();
        options.KnownIPNetworks.Clear();

        app.UseForwardedHeaders(options);
    }
}
