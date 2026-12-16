namespace TradeWork.Application.Users;

public interface IPasswordHasher
{
    string Hash(string password);
}
