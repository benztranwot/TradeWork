using TradeWork.Domain.Jobs;

namespace TradeWork.Application.Jobs;

public sealed class PostJobHandler(IJobRepository jobs)
{
    public async Task<JobDetails?> HandleAsync(
        Guid clientId,
        short tradeId,
        string title,
        string description,
        int budgetMin,
        int budgetMax,
        string zip,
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

        var added = await jobs.TryAddAsync(job, cancellationToken);
        return added ? await jobs.FindByIdAsync(job.Id, cancellationToken) : null;
    }
}
