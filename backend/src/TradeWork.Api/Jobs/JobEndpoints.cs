using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using TradeWork.Api.Auth;
using TradeWork.Application.Jobs;

namespace TradeWork.Api.Jobs;

public static class JobEndpoints
{
    private const int MaxPage = 10_000;

    public static void MapJobEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/v1/jobs").RequireAuthorization();

        group.MapPost("/", PostAsync).RequireAuthorization(AuthPolicies.Client);
        group.MapGet("/mine", ListMineAsync).RequireAuthorization(AuthPolicies.Client);
        group.MapGet("/feed", ListFeedAsync).RequireAuthorization(AuthPolicies.Pro);
        group.MapGet("/{id:guid}", GetAsync);
    }

    private static async Task<IResult> PostAsync(
        PostJobRequest request,
        ClaimsPrincipal principal,
        PostJobHandler handler,
        CancellationToken cancellationToken
    )
    {
        var job = await handler.HandleAsync(
            principal.GetUserId(),
            request.TradeId,
            request.Title,
            request.Description,
            request.BudgetMin,
            request.BudgetMax,
            request.Zip,
            cancellationToken
        );

        if (job is null)
        {
            return Results.Problem(
                title: "This trade doesn't exist.",
                statusCode: StatusCodes.Status400BadRequest
            );
        }

        return Results.Created($"/api/v1/jobs/{job.Id}", job);
    }

    private static Task<JobPage> ListMineAsync(
        ClaimsPrincipal principal,
        IJobRepository jobs,
        CancellationToken cancellationToken,
        [Range(1, MaxPage)] int page = 1
    ) => jobs.ListByClientAsync(principal.GetUserId(), page, cancellationToken);

    private static Task<JobPage> ListFeedAsync(
        IJobRepository jobs,
        CancellationToken cancellationToken,
        short? tradeId = null,
        [Range(1, MaxPage)] int page = 1
    ) => jobs.ListOpenAsync(tradeId, page, cancellationToken);

    private static async Task<IResult> GetAsync(
        Guid id,
        IJobRepository jobs,
        CancellationToken cancellationToken
    )
    {
        var job = await jobs.FindByIdAsync(id, cancellationToken);
        return job is null ? Results.NotFound() : Results.Ok(job);
    }
}
