namespace TradeWork.Application.Trades;

public sealed class Trade
{
    public short Id { get; init; }
    public string Name { get; init; } = "";
    public string Slug { get; init; } = "";
}
