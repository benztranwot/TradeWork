# TradeWork

A marketplace that connects homeowners and landlords with tradespeople such as electricians, plumbers and painters.
Clients post jobs, pros send bids, and the client hires the one they like. One codebase runs on iPhone, Android and the web.

**Live demo:** https://delightful-mushroom-02b1deb10.8.azurestaticapps.net (the free server sleeps when idle, so the first load can take a minute)

<table>
  <tr>
    <th width="25%">Client: my jobs</th>
    <th width="25%">Client: compare bids</th>
    <th width="25%">Pro: open jobs</th>
    <th width="25%">Pro: my bids</th>
  </tr>
  <tr>
    <td width="25%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/my-jobs-dark.png">
        <img src="docs/images/my-jobs.png" width="200" alt="A client's jobs with the number of bids on each">
      </picture>
    </td>
    <td width="25%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/compare-bids-dark.png">
        <img src="docs/images/compare-bids.png" width="200" alt="Three bids on a painting job">
      </picture>
    </td>
    <td width="25%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/open-jobs-dark.png">
        <img src="docs/images/open-jobs.png" width="200" alt="Open jobs with a trade filter">
      </picture>
    </td>
    <td width="25%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/my-bids-dark.png">
        <img src="docs/images/my-bids.png" width="200" alt="A pro's bids, with the won job first">
      </picture>
    </td>
  </tr>
</table>

## Try the demo

Sign in with one of these accounts. The password for all of them is `hashed123456`.

| Account | Email |
| --- | --- |
| Client with five jobs and several bids | `demo.client@example.com` |
| Pro who has won a job | `demo.pro@example.com` |
| Pro whose bid wasn't chosen | `demo.pro3@example.com` |

Everyone shares these accounts, so jobs and bids change over time. You can also create your own account with a made-up
email address.

## Tech stack

- **API:** ASP.NET Core (.NET 10), Dapper, PostgreSQL
- **Mobile + web:** React Native (Expo), TypeScript
- **DevOps:** Docker, GitHub Actions, Render, Neon, Azure Static Web Apps
- **Testing:** xUnit integration tests against a real PostgreSQL in Testcontainers

## Local setup

Requires Docker Desktop, the .NET 10 SDK and Node.js 24.

### Database

```
cp .env.example .env
docker compose up -d --wait
```

Set your own `POSTGRES_PASSWORD` in `.env` (letters and digits). The `POSTGRES_*` values only configure the
Docker container. Postgres listens on `localhost:5433`.

### API and migrations

The API and the Migrator read `ConnectionStrings:Postgres` from the shared `tradework-dev` user-secrets store
(or from the `ConnectionStrings__Postgres` environment variable). Use the same database, user and password as `.env`:

`Jwt:SigningKey` signs the login tokens. Use a random Base64 value of at least 32 bytes.

```
dotnet user-secrets set "ConnectionStrings:Postgres" "Host=localhost;Port=5433;Database=tradework;Username=tradework;Password=<your-password>" --project backend/src/TradeWork.Api
dotnet user-secrets set "Jwt:SigningKey" "<random-base64-key>" --project backend/src/TradeWork.Api
dotnet run --project backend/src/TradeWork.Migrator
dotnet run --project backend/src/TradeWork.Api
```

The API listens on `http://localhost:5080` (`/health/live`, `/health/ready`).

To add sample jobs, bids and the [demo accounts](docs/hosting.md#demo-data), choose a password for them and run the
Migrator again:

```
dotnet user-secrets set "DemoPassword" "<demo-password>" --project backend/src/TradeWork.Migrator
dotnet run --project backend/src/TradeWork.Migrator
```

### Mobile and web

```
cd mobile
cp .env.example .env
npm install
npx expo start
```

Set `EXPO_PUBLIC_API_URL` in `mobile/.env` to your computer's LAN IP (for example `http://192.168.1.50:5080`) so a
phone on the same Wi-Fi can reach the API. Press `w` for the web version, or scan the QR code with Expo Go.

Plain HTTP only works in development. Production builds require an `https://` API URL.

### Run the backend in Docker

Set `JWT_SIGNING_KEY` in `.env` to a random Base64 value of at least 32 bytes, then run:

```
docker compose --profile app up -d --build --wait
```

Starts Postgres, applies migrations and serves the API at http://localhost:8080.
