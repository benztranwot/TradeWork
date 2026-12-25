using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using TradeWork.Api.Auth;

namespace TradeWork.Api.RateLimiting;

public static class RateLimits
{
    public const string Auth = "auth";
    public const string PostJob = "post-job";
    public const string PlaceBid = "place-bid";

    public static void AddRateLimits(this IServiceCollection services, IConfiguration configuration)
    {
        var limits = configuration.GetRequiredSection("RateLimits");

        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = AddRetryAfter;

            options.AddLimitPerMinute(
                Auth,
                limits.GetValue<int>("AuthRequestsPerMinute"),
                context => context.Connection.RemoteIpAddress?.ToString() ?? "unknown"
            );
            options.AddLimitPerMinute(
                PostJob,
                limits.GetValue<int>("JobPostsPerMinute"),
                context => context.User.GetUserId().ToString()
            );
            options.AddLimitPerMinute(
                PlaceBid,
                limits.GetValue<int>("BidsPerMinute"),
                context => context.User.GetUserId().ToString()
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

    private static void AddLimitPerMinute(
        this RateLimiterOptions options,
        string policyName,
        int permitLimit,
        Func<HttpContext, string> getCaller
    ) =>
        options.AddPolicy(
            policyName,
            context =>
                RateLimitPartition.GetFixedWindowLimiter(
                    getCaller(context),
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = permitLimit,
                        Window = TimeSpan.FromMinutes(1),
                    }
                )
        );

    private static ValueTask AddRetryAfter(
        OnRejectedContext context,
        CancellationToken cancellationToken
    )
    {
        if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
        {
            var seconds = (int)Math.Ceiling(retryAfter.TotalSeconds);
            context.HttpContext.Response.Headers.RetryAfter = seconds.ToString(
                CultureInfo.InvariantCulture
            );
        }
        return ValueTask.CompletedTask;
    }
}
