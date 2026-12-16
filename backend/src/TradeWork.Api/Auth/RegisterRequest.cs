using System.ComponentModel.DataAnnotations;
using TradeWork.Domain.Users;

namespace TradeWork.Api.Auth;

public sealed class RegisterRequest
{
    [Required]
    [MaxLength(254)]
    [RegularExpression(@"[^@\s]+@[^@\s]+\.[^@\s]+", ErrorMessage = "Enter a valid email address.")]
    public string Email { get; init; } = "";

    [Required]
    [StringLength(128, MinimumLength = 12)]
    public string Password { get; init; } = "";

    [Required]
    [MaxLength(80)]
    public string DisplayName { get; init; } = "";

    [Required]
    public UserRole? Role { get; init; }
}
