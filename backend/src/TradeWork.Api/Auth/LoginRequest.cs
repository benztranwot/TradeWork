using System.ComponentModel.DataAnnotations;

namespace TradeWork.Api.Auth;

public sealed class LoginRequest
{
    [Required]
    [MaxLength(254)]
    public string Email { get; init; } = "";

    [Required]
    [MaxLength(128)]
    public string Password { get; init; } = "";
}
