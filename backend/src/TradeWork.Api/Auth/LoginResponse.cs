namespace TradeWork.Api.Auth;

public sealed class LoginResponse
{
    public required string AccessToken { get; init; }
    public required DateTimeOffset ExpiresAt { get; init; }
    public required UserResponse User { get; init; }
}
