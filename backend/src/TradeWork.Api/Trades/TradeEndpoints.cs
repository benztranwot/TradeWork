using TradeWork.Application.Trades;

namespace TradeWork.Api.Trades;

public static class TradeEndpoints
{
    public static void MapTradeEndpoints(this IEndpointRouteBuilder routes)
    {
        routes.MapGet(
            "/api/v1/trades",
            (ITradeRepository trades, CancellationToken cancellationToken) =>
                trades.ListAsync(cancellationToken)
        );
    }
}
