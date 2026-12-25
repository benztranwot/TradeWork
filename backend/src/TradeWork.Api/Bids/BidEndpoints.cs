using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using TradeWork.Api.Auth;
using TradeWork.Api.Idempotency;
using TradeWork.Api.RateLimiting;
using TradeWork.Application.Bids;
using TradeWork.Application.Jobs;
using TradeWork.Application.Paging;
using TradeWork.Domain.Users;

namespace TradeWork.Api.Bids;

public static class BidEndpoints
{
    public static void MapBidEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/v1/jobs/{jobId:guid}/bids").RequireAuthorization();

        group
            .MapPost("/", PlaceAsync)
            .RequireAuthorization(AuthPolicies.Pro)
            .RequireRateLimiting(RateLimits.PlaceBid);
        group.MapGet("/", ListAsync);
        group
            .MapPost("/{bidId:guid}/accept", AcceptAsync)
            .RequireAuthorization(AuthPolicies.Client);

        routes.MapGet("/api/v1/bids/mine", ListMineAsync).RequireAuthorization(AuthPolicies.Pro);
    }

    private static async Task<IResult> PlaceAsync(
        Guid jobId,
        PlaceBidRequest request,
        [FromHeader(Name = IdempotencyKeyFactory.HeaderName)] Guid? idempotencyKey,
        HttpContext context,
        PlaceBidHandler handler,
        CancellationToken cancellationToken
    )
    {
        var result = await handler.HandleAsync(
            jobId,
            context.User.GetUserId(),
            request.Amount,
            request.EstimatedDays,
            request.Message,
            IdempotencyKeyFactory.Create(context, idempotencyKey, request),
            cancellationToken
        );

        return result.Outcome switch
        {
            PlaceBidOutcome.Placed => Results.Json(
                result.Bid,
                statusCode: StatusCodes.Status201Created
            ),
            PlaceBidOutcome.JobNotFound => Results.NotFound(),
            PlaceBidOutcome.JobNotOpen => Conflict("This job is no longer open for bids."),
            PlaceBidOutcome.AlreadyBid => Conflict("You've already placed a bid on this job."),
            PlaceBidOutcome.KeyReused => IdempotencyKeyFactory.KeyReused(),
            _ => throw new InvalidOperationException($"Unexpected outcome {result.Outcome}."),
        };
    }

    private static async Task<IResult> ListAsync(
        Guid jobId,
        ClaimsPrincipal principal,
        IJobRepository jobs,
        IBidRepository bids,
        CancellationToken cancellationToken
    )
    {
        var userId = principal.GetUserId();
        var job = await jobs.FindByIdAsync(jobId, cancellationToken);
        if (job is null)
        {
            return Results.NotFound();
        }

        if (principal.IsInRole(nameof(UserRole.Pro)))
        {
            var ownBid = await bids.FindByJobAndProAsync(jobId, userId, cancellationToken);
            return Results.Ok(ownBid is null ? Array.Empty<BidDetails>() : new[] { ownBid });
        }

        return job.ClientId == userId
            ? Results.Ok(await bids.ListByJobAsync(jobId, cancellationToken))
            : Results.NotFound();
    }

    private static Task<Page<ProBidSummary>> ListMineAsync(
        ClaimsPrincipal principal,
        IBidRepository bids,
        CancellationToken cancellationToken,
        [Range(1, PageLimits.MaxPage)] int page = 1
    ) => bids.ListByProAsync(principal.GetUserId(), page, cancellationToken);

    private static async Task<IResult> AcceptAsync(
        Guid jobId,
        Guid bidId,
        ClaimsPrincipal principal,
        AcceptBidHandler handler,
        CancellationToken cancellationToken
    )
    {
        var result = await handler.HandleAsync(
            jobId,
            bidId,
            principal.GetUserId(),
            cancellationToken
        );

        return result.Outcome switch
        {
            AcceptBidOutcome.Accepted => Results.Ok(result.Bid),
            AcceptBidOutcome.NotFound => Results.NotFound(),
            AcceptBidOutcome.JobAlreadyAwarded => Conflict(
                "You've already accepted another bid for this job."
            ),
            _ => throw new InvalidOperationException($"Unexpected outcome {result.Outcome}."),
        };
    }

    private static IResult Conflict(string title) =>
        Results.Problem(title: title, statusCode: StatusCodes.Status409Conflict);
}
