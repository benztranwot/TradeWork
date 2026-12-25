using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using TradeWork.Api.Auth;
using TradeWork.Api.Idempotency;
using TradeWork.Api.RateLimiting;
using TradeWork.Application.Bids;
using TradeWork.Application.Jobs;
using TradeWork.Application.Paging;
using TradeWork.Domain.Jobs;
using TradeWork.Domain.Users;

namespace TradeWork.Api.Jobs;

public static class JobEndpoints
{
    public static void MapJobEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/v1/jobs").RequireAuthorization();

        group
            .MapPost("/", PostAsync)
            .RequireAuthorization(AuthPolicies.Client)
            .RequireRateLimiting(RateLimits.PostJob);
        group.MapGet("/mine", ListMineAsync).RequireAuthorization(AuthPolicies.Client);
        group.MapGet("/feed", ListFeedAsync).RequireAuthorization(AuthPolicies.Pro);
        group.MapGet("/{id:guid}", GetAsync);
        group.MapGet("/{id:guid}/contact", GetContactAsync);
    }

    private static async Task<IResult> PostAsync(
        PostJobRequest request,
        [FromHeader(Name = IdempotencyKeyFactory.HeaderName)] Guid? idempotencyKey,
        HttpContext context,
        PostJobHandler handler,
        CancellationToken cancellationToken
    )
    {
        var result = await handler.HandleAsync(
            context.User.GetUserId(),
            request.TradeId,
            request.Title,
            request.Description,
            request.BudgetMin,
            request.BudgetMax,
            request.Zip,
            IdempotencyKeyFactory.Create(context, idempotencyKey, request),
            cancellationToken
        );

        return result.Outcome switch
        {
            PostJobOutcome.Posted => Results.Created($"/api/v1/jobs/{result.Job!.Id}", result.Job),
            PostJobOutcome.UnknownTrade => Results.Problem(
                title: "This trade doesn't exist.",
                statusCode: StatusCodes.Status400BadRequest
            ),
            PostJobOutcome.KeyReused => IdempotencyKeyFactory.KeyReused(),
            _ => throw new InvalidOperationException($"Unexpected outcome {result.Outcome}."),
        };
    }

    private static Task<Page<ClientJobSummary>> ListMineAsync(
        ClaimsPrincipal principal,
        IJobRepository jobs,
        CancellationToken cancellationToken,
        [Range(1, PageLimits.MaxPage)] int page = 1
    ) => jobs.ListByClientAsync(principal.GetUserId(), page, cancellationToken);

    private static async Task<IResult> ListFeedAsync(
        JobFeed feed,
        CancellationToken cancellationToken,
        short? tradeId = null,
        Guid? cursor = null
    ) =>
        Results.Bytes(
            await feed.GetPageJsonAsync(tradeId, cursor, cancellationToken),
            "application/json; charset=utf-8"
        );

    private static async Task<IResult> GetAsync(
        Guid id,
        ClaimsPrincipal principal,
        IJobRepository jobs,
        IBidRepository bids,
        CancellationToken cancellationToken
    )
    {
        var job = await jobs.FindByIdAsync(id, cancellationToken);
        return job is not null && await CanViewAsync(principal, job, bids, cancellationToken)
            ? Results.Ok(job)
            : Results.NotFound();
    }

    private static async Task<IResult> GetContactAsync(
        Guid id,
        ClaimsPrincipal principal,
        IJobRepository jobs,
        CancellationToken cancellationToken
    )
    {
        var contact = await jobs.FindContactAsync(id, principal.GetUserId(), cancellationToken);
        return contact is null ? Results.NotFound() : Results.Ok(contact);
    }

    private static async Task<bool> CanViewAsync(
        ClaimsPrincipal principal,
        JobDetails job,
        IBidRepository bids,
        CancellationToken cancellationToken
    )
    {
        var userId = principal.GetUserId();
        if (!principal.IsInRole(nameof(UserRole.Pro)))
        {
            return job.ClientId == userId;
        }

        return job.Status == JobStatus.Open
            || await bids.FindByJobAndProAsync(job.Id, userId, cancellationToken) is not null;
    }
}
