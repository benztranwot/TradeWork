# TradeWork

[![CI](https://github.com/benztranwot/TradeWork/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/benztranwot/TradeWork/actions/workflows/ci.yml)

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

| Account                                | Email                     |
| -------------------------------------- | ------------------------- |
| Client with five jobs and several bids | `demo.client@example.com` |
| Pro who has won a job                  | `demo.pro@example.com`    |
| Pro whose bid wasn't chosen            | `demo.pro3@example.com`   |

Everyone shares these accounts, so jobs and bids change over time. You can also create your own account with a made-up
email address.

## Architecture

The live demo runs on free plans with one API instance and one database:

```mermaid
flowchart LR
    phone[Phone app] --> api[API on Render]
    browser[Browser] --> web[Web app on Azure]
    browser --> api
    api --> db[(PostgreSQL on Neon)]
```

The load tests run the same API in a larger setup with Docker Compose on one computer. Prometheus and Grafana record the
metrics.

```mermaid
flowchart TB
    k6[k6 load test] --> nginx[nginx]
    nginx --> api1[API 1]
    nginx --> api2[API 2]
    nginx --> api3[API 3]
    api1 & api2 & api3 --> redis[(Redis cache)]
    api1 & api2 & api3 --> pgbouncer[PgBouncer]
    pgbouncer --> primary[(PostgreSQL)]
    primary -. replication .-> standby[(Standby)]
```

The [system design](docs/system-design.md) covers the capacity estimate, targets and scaling plan, and the
[decision records](docs/adr) explain each choice.

## Performance

Mixed traffic on 200,000 jobs and 1,000,000 bids: 70% job feed, 20% job details, 8% bids, 2% new jobs with a hire.

|                     | Baseline                                  | Optimized                                               |
| ------------------- | ----------------------------------------- | ------------------------------------------------------- |
| Requests per second | About 7, with PostgreSQL at its CPU limit | About 7,000, within all response time and error targets |
| Job feed p95        | 15.8 s with 50 users                      | 72 to 76 ms with 6,900 users                            |
| CPU limits          | 3 CPUs: one API, PostgreSQL               | 8 CPUs: three APIs, PostgreSQL, nginx, PgBouncer, Redis |

Each step removed the bottleneck that the previous test had found:

| Step                                                  | Result                                                    |
| ----------------------------------------------------- | --------------------------------------------------------- |
| [Indexes and cursor paging](docs/perf/feed-index.md)  | Feed p95 from 15,754 to 23 ms with 50 users               |
| [Connection pooling](docs/perf/connection-pooling.md) | Feed p95 from 516 to 25 ms with 400 users                 |
| [Three API instances](docs/perf/load-balancer.md)     | Feed p95 from 99 to 21 ms with 800 users                  |
| [Feed cache in Redis](docs/perf/feed-cache.md)        | Limit from about 1,500 to about 5,400 requests per second |
| [Less CPU time per request](docs/perf/cpu-time.md)    | Limit from about 5,150 to about 7,500 requests per second |

Results vary between days, so the last step measured both versions on the same night and starts from a slightly lower number
than the step before it. k6 shares the computer (Intel Core i5-13400F) with all containers.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/load-test-dark.png">
  <img src="docs/images/load-test.png" alt="Requests per second and CPU by container">
</picture>

The last step in Grafana. Left half: the previous version with 5,100 and 5,400 users, with PostgreSQL at its limit of 200%.
Right half: the new version with 6,000 and 6,300 users.

## Reliability and security

- **[Frozen API instance](docs/perf/failover.md):** the p95 during the failure fell from about 19 s to between 75 and
  130 ms.
- **[Database crash](docs/perf/failover.md):** with a scripted switch to the standby, the API was ready again in about
  6 seconds and no confirmed write was lost. Starting the switch is manual.
- **[30-minute runs](docs/perf/failover.md):** two runs at about 3,600 requests per second met all targets. One had no
  server errors, the other had 0.03%.
- **[Rate limits](docs/perf/rate-limits.md):** one account sending 3,000 bids per second doesn't slow down other users.
- **Safe retries:** repeating a request with the same idempotency key within 24 hours never creates a second job or bid.
- **[Security](docs/security.md):** hashed passwords, access checks, security headers and the known limits.

## Tech stack

- **API:** ASP.NET Core (.NET 10), Dapper, PostgreSQL
- **Mobile + web:** React Native (Expo), TypeScript
- **DevOps:** Docker, GitHub Actions, CodeQL, Render, Neon, Azure Static Web Apps
- **Load tests:** k6, nginx, PgBouncer, Redis, Prometheus, Grafana
- **Testing:** xUnit integration tests against a real PostgreSQL in Testcontainers

## Local setup

Requires Docker Desktop, the .NET 10 SDK and Node.js 24. Run the commands in each section from the repository root.

### Database

Copy `.env.example` to `.env` and set your own `POSTGRES_PASSWORD` (letters and digits). Then start the database:

```
docker compose up -d --wait
```

PostgreSQL listens on `localhost:5433`.

### API and migrations

The API and the Migrator read `ConnectionStrings:Postgres` from the shared `tradework-dev` user-secrets store
(or from the `ConnectionStrings__Postgres` environment variable). Use the same database, user and password as in `.env`.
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

Copy `mobile/.env.example` to `mobile/.env`. For the web version, set `EXPO_PUBLIC_API_URL` to `http://localhost:5080`. For
a phone on the same Wi-Fi, use your computer's LAN IP, for example `http://192.168.1.50:5080`. Then run:

```
cd mobile
npm install
npx expo start
```

Press `w` for the web version, or scan the QR code with Expo Go.

Plain HTTP only works in development. Production builds require an `https://` API URL.

### Run the backend in Docker

Set `JWT_SIGNING_KEY` in `.env` to a random Base64 value of at least 32 bytes, then run:

```
docker compose --profile app up -d --build --wait
```

Starts Postgres, applies migrations and serves the API at http://localhost:8080.

### Tests

```
cd backend
dotnet test
```

The tests start their own PostgreSQL and need Docker to be running.

### Load tests

Requires [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) and the same `.env` file, including `JWT_SIGNING_KEY`.

```
docker compose -f docker-compose.perf.yml up -d --build --wait
node perf/run.mjs my-test 50
```

The first start creates the test data. The example runs 50 users for 2 minutes, three times, and saves the results in
`perf/results/my-test`. The dashboard is at http://localhost:3000.

To stop everything:

```
docker compose -f docker-compose.perf.yml down
```
