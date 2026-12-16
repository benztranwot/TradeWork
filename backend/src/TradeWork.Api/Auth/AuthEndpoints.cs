using TradeWork.Application.Users;

namespace TradeWork.Api.Auth;

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/v1/auth");

        group.MapPost("/register", RegisterAsync);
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

        return Results.Json(
            new UserResponse(user.Id, user.Email, user.DisplayName, user.Role),
            statusCode: StatusCodes.Status201Created
        );
    }
}
