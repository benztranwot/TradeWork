using System.ComponentModel.DataAnnotations;

namespace TradeWork.Api.Jobs;

public sealed class PostJobRequest : IValidatableObject
{
    private const int MaxBudget = 1_000_000;

    [Range(1, short.MaxValue, ErrorMessage = "Choose a trade.")]
    public short TradeId { get; init; }

    [Required]
    [MaxLength(100)]
    public string Title { get; init; } = "";

    [Required]
    [MaxLength(4000)]
    public string Description { get; init; } = "";

    [Range(1, MaxBudget)]
    public int BudgetMin { get; init; }

    [Range(1, MaxBudget)]
    public int BudgetMax { get; init; }

    [Required]
    [RegularExpression("[0-9]{5}", ErrorMessage = "Enter a 5-digit ZIP code.")]
    public string Zip { get; init; } = "";

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (BudgetMax < BudgetMin)
        {
            yield return new ValidationResult(
                "The maximum budget can't be lower than the minimum.",
                [nameof(BudgetMax)]
            );
        }
    }
}
