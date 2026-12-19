using System.Security.Cryptography;
using System.Text.Json;
using TradeWork.Api.Auth;
using TradeWork.Application.Idempotency;

namespace TradeWork.Api.Idempotency;

public static class IdempotencyKeyFactory
{
    public const string HeaderName = "Idempotency-Key";

    public static IdempotencyKey? Create<TRequest>(
        HttpContext context,
        Guid? value,
        TRequest request
    )
    {
        if (value is null)
        {
            return null;
        }

        var fingerprint = JsonSerializer.SerializeToUtf8Bytes(
            new { Path = context.Request.Path.Value, Request = request }
        );

        return new IdempotencyKey(
            context.User.GetUserId(),
            value.Value,
            Convert.ToHexString(SHA256.HashData(fingerprint))
        );
    }

    public static IResult KeyReused() =>
        Results.Problem(
            title: "This request was already sent with different details.",
            statusCode: StatusCodes.Status422UnprocessableEntity
        );
}
