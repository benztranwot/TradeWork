using System.Security.Claims;
using TradeWork.Api.Auth;
using TradeWork.Application.Bids;
using TradeWork.Application.Jobs;
using TradeWork.Domain.Users;

namespace TradeWork.Api.Bids;

public static class BidEndpoints
{
    public static void MapBidEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/v1/jobs/{jobId:guid}/bids").RequireAuthorization();

        group.MapPost("/", PlaceAsync).RequireAuthorization(AuthPolicies.Pro);
        group.MapGet("/", ListAsync);
    }

    private static async Task<IResult> PlaceAsync(
        Guid jobId,
        PlaceBidRequest request,
        ClaimsPrincipal principal,
        PlaceBidHandler handler,
        CancellationToken cancellationToken
    )
    {
        var result = await handler.HandleAsync(
            jobId,
            principal.GetUserId(),
            request.Amount,
            request.EstimatedDays,
            request.Message,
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

    private static IResult Conflict(string title) =>
        Results.Problem(title: title, statusCode: StatusCodes.Status409Conflict);
}
