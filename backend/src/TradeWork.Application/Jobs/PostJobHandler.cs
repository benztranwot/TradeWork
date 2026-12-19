using TradeWork.Application.Idempotency;
using TradeWork.Domain.Jobs;

namespace TradeWork.Application.Jobs;

public sealed class PostJobHandler(IJobRepository jobs)
{
    public async Task<PostJobResult> HandleAsync(
        Guid clientId,
        short tradeId,
        string title,
        string description,
        int budgetMin,
        int budgetMax,
        string zip,
        IdempotencyKey? key,
        CancellationToken cancellationToken
    )
    {
        var job = new Job(
            Guid.CreateVersion7(),
            clientId,
            tradeId,
            title.Trim(),
            description.Trim(),
            budgetMin,
            budgetMax,
            zip,
            JobStatus.Open
        );

        var result = await jobs.TryAddAsync(job, key, cancellationToken);
        return result.Outcome switch
        {
            AddOutcome.Rejected => new PostJobResult(PostJobOutcome.UnknownTrade),
            AddOutcome.KeyReused => new PostJobResult(PostJobOutcome.KeyReused),
            _ => new PostJobResult(
                PostJobOutcome.Posted,
                await jobs.FindByIdAsync(result.ResourceId, cancellationToken)
            ),
        };
    }
}
