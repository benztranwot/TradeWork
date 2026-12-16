using System.Security.Claims;
using TradeWork.Application.Users;

namespace TradeWork.Api.Auth;

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/v1/auth").RequireRateLimiting(AuthRateLimit.PolicyName);

        group.MapPost("/register", RegisterAsync);
        group.MapPost("/login", LoginAsync);

        routes.MapGet("/api/v1/me", GetMeAsync).RequireAuthorization();
    }

    private static async Task<IResult> RegisterAsync(
        RegisterRequest request,
        RegisterUserHandler handler,
        CancellationToken cancellationToken
    )
    {
        var user = await handler.HandleAsync(
            request.Email,
            request.Password,
            request.DisplayName,
            request.Role!.Value,
            cancellationToken
        );

        if (user is null)
        {
            return Results.Problem(
                title: "An account with this email already exists.",
                statusCode: StatusCodes.Status409Conflict
            );
        }

        return Results.Json(UserResponse.From(user), statusCode: StatusCodes.Status201Created);
    }

    private static async Task<IResult> LoginAsync(
        LoginRequest request,
        LoginHandler handler,
        CancellationToken cancellationToken
    )
    {
        var result = await handler.HandleAsync(request.Email, request.Password, cancellationToken);

        if (result is null)
        {
            return Results.Problem(
                title: "Email or password is incorrect.",
                statusCode: StatusCodes.Status401Unauthorized
            );
        }

        return Results.Ok(
            new LoginResponse
            {
                AccessToken = result.Token.Value,
                ExpiresAt = result.Token.ExpiresAt,
                User = UserResponse.From(result.User),
            }
        );
    }

    private static async Task<IResult> GetMeAsync(
        ClaimsPrincipal principal,
        IUserRepository users,
        CancellationToken cancellationToken
    )
    {
        if (!Guid.TryParse(principal.FindFirstValue("sub"), out var userId))
        {
            return Results.Unauthorized();
        }

        var user = await users.FindByIdAsync(userId, cancellationToken);
        return user is null ? Results.Unauthorized() : Results.Ok(UserResponse.From(user));
    }
}
