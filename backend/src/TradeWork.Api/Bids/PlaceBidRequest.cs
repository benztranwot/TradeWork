using System.ComponentModel.DataAnnotations;

namespace TradeWork.Api.Bids;

public sealed class PlaceBidRequest
{
    [Range(1, 1_000_000)]
    public int Amount { get; init; }

    [Range(1, 365)]
    public int EstimatedDays { get; init; }

    [Required]
    [MaxLength(2000)]
    public string Message { get; init; } = "";
}
