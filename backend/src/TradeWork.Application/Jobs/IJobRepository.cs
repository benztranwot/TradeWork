using TradeWork.Application.Idempotency;
using TradeWork.Application.Paging;
using TradeWork.Domain.Jobs;

namespace TradeWork.Application.Jobs;

public interface IJobRepository
{
    Task<AddResult> TryAddAsync(Job job, IdempotencyKey? key, CancellationToken cancellationToken);

    Task<JobDetails?> FindByIdAsync(Guid id, CancellationToken cancellationToken);

    Task<JobContact?> FindContactAsync(
        Guid jobId,
        Guid userId,
        CancellationToken cancellationToken
    );

    Task<Page<ClientJobSummary>> ListByClientAsync(
        Guid clientId,
        int page,
        CancellationToken cancellationToken
    );

    Task<CursorPage<JobSummary>> ListOpenAsync(
        short? tradeId,
        Guid? cursor,
        CancellationToken cancellationToken
    );
}
