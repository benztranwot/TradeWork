FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /source

COPY global.json ./
COPY src/TradeWork.Domain/TradeWork.Domain.csproj src/TradeWork.Domain/
COPY src/TradeWork.Application/TradeWork.Application.csproj src/TradeWork.Application/
COPY src/TradeWork.Infrastructure/TradeWork.Infrastructure.csproj src/TradeWork.Infrastructure/
COPY src/TradeWork.Api/TradeWork.Api.csproj src/TradeWork.Api/
COPY src/TradeWork.Migrator/TradeWork.Migrator.csproj src/TradeWork.Migrator/
RUN dotnet restore src/TradeWork.Api && dotnet restore src/TradeWork.Migrator

COPY src/ src/
COPY db/ db/
RUN dotnet publish src/TradeWork.Api --no-restore --configuration Release --output /out/api
RUN dotnet publish src/TradeWork.Migrator --no-restore --configuration Release --output /out/migrator

FROM mcr.microsoft.com/dotnet/runtime:10.0 AS migrator
WORKDIR /app
COPY --from=build /out/migrator ./
USER $APP_UID
ENTRYPOINT ["dotnet", "TradeWork.Migrator.dll"]

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS api
WORKDIR /app
COPY --from=build /out/api ./
ARG APP_VERSION=dev
ENV APP_VERSION=$APP_VERSION
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "TradeWork.Api.dll"]