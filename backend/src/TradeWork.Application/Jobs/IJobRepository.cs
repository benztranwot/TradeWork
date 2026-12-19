using TradeWork.Application.Idempotency;
using TradeWork.Domain.Jobs;

namespace TradeWork.Application.Jobs;

public interface IJobRepository
{
    Task<AddResult> TryAddAsync(Job job, IdempotencyKey? key, CancellationToken cancellationToken);

    Task<JobDetails?> FindByIdAsync(Guid id, CancellationToken cancellationToken);

    Task<JobPage> ListByClientAsync(Guid clientId, int page, CancellationToken cancellationToken);

    Task<JobPage> ListOpenAsync(short? tradeId, int page, CancellationToken cancellationToken);
}
