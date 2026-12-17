using TradeWork.Domain.Jobs;

namespace TradeWork.Application.Jobs;

public interface IJobRepository
{
    Task<bool> TryAddAsync(Job job, CancellationToken cancellationToken);

    Task<JobDetails?> FindByIdAsync(Guid id, CancellationToken cancellationToken);

    Task<JobPage> ListByClientAsync(Guid clientId, int page, CancellationToken cancellationToken);

    Task<JobPage> ListOpenAsync(short? tradeId, int page, CancellationToken cancellationToken);
}
