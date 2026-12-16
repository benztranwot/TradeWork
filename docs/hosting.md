# Hosting

| Part     | Service               | Plan | Region               |
| -------- | --------------------- | ---- | -------------------- |
| Database | Neon, Postgres 16     | Free | AWS US East 2 (Ohio) |
| API      | Render web service    | Free | Ohio                 |
| Web app  | Azure Static Web Apps | Free | Global               |

## API

- URL: https://tradework-api.onrender.com
- Image: `ghcr.io/benztranwot/tradework-api`
- Health check path: `/health/live`

| Variable                      | Value                          |
| ----------------------------- | ------------------------------ |
| `PORT`                        | `8080`                         |
| `ConnectionStrings__Postgres` | Secret, direct Neon connection |
| `Cors__AllowedOrigins__0`     | The web app's URL              |
| `Jwt__SigningKey`             | Secret, random 32-byte Base64  |
| `ClientIpHeader`              | `CF-Connecting-IP`             |

## Database

Migrations run from `ghcr.io/benztranwot/tradework-migrator` over Neon's direct connection.

## Releases

- Migrations must work with both the previous and the new API version.
- To remove or rename a column, first release an API that no longer uses it, then drop it in a later release.
- If a deployment fails after a migration, fix the problem and release again instead of reversing the migration.
