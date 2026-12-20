namespace TradeWork.Application.Paging;

public sealed record Page<T>(IReadOnlyList<T> Items, int? NextPage);
