# Hosting

| Part     | Service            | Plan | Region               |
| -------- | ------------------ | ---- | -------------------- |
| Database | Neon, Postgres 16  | Free | AWS US East 2 (Ohio) |
| API      | Render web service | Free | Ohio                 |

## API

- URL: https://tradework-api.onrender.com
- Image: `ghcr.io/benztranwot/tradework-api`
- Health check path: `/health/live`

| Variable                      | Value                          |
| ----------------------------- | ------------------------------ |
| `PORT`                        | `8080`                         |
| `ConnectionStrings__Postgres` | Secret, direct Neon connection |

## Database

Migrations run from `ghcr.io/benztranwot/tradework-migrator` over Neon's direct connection.
