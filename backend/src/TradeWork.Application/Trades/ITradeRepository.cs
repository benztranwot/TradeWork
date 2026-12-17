namespace TradeWork.Application.Trades;

public interface ITradeRepository
{
    Task<IReadOnlyList<Trade>> ListAsync(CancellationToken cancellationToken);
}
