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

## Demo data

If the `DEMO_PASSWORD` secret of the `production` environment is set, each deployment adds sample jobs and bids and
gives these accounts that password, which must have 12 to 128 characters. Without the secret, or if someone else has
already registered one of these emails, the demo data is skipped and the deployment continues.

| Email                     | Role   |
| ------------------------- | ------ |
| `demo.client@example.com` | Client |
| `demo.pro@example.com`    | Pro    |
| `demo.pro2@example.com`   | Pro    |
| `demo.pro3@example.com`   | Pro    |

Deploying again updates the password but never resets jobs or bids that visitors have changed.

## Releases

- Migrations must work with both the previous and the new API version.
- To remove or rename a column, first release an API that no longer uses it, then drop it in a later release.
- If a deployment fails after a migration, fix the problem and release again instead of reversing the migration.
