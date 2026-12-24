namespace TradeWork.Application.Paging;

public sealed record CursorPage<T>(IReadOnlyList<T> Items, Guid? NextCursor);
