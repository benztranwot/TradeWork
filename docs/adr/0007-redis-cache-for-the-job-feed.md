# 7. Redis cache for the job feed

**Status:** Accepted

## Context

The job feed is 70% of the traffic, and many Pros read the same pages. Without a cache, PostgreSQL reaches its CPU limit
between 1,500 and 1,800 users.

## Decision

Job feed pages are kept in Redis for 5 seconds as ready-to-send JSON and shared by all API instances. Each instance also
keeps a page in its own memory for 1 second. Pages expire and aren't removed when a job changes. The cache is used only
when a Redis connection string is configured. Idempotency keys stay in PostgreSQL, where they are saved in the same
transaction as the job or bid.

## Consequences

- A new job can appear, and an awarded job can stay visible, up to 6 seconds late. Bids are still checked against the
  database.
- When Redis is unavailable, the API reads the feed from PostgreSQL, which then carries the full load.
- Redis is one more service to run.
- The live app runs without Redis because it has little traffic.
