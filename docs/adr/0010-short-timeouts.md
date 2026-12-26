# 10. Short timeouts between nginx, the API and the database

**Status:** Accepted

## Context

With the default timeouts, nginx waits up to 60 seconds for an API instance that doesn't answer, and the API waits up to 15
seconds for a database connection. One frozen instance raised the p95 of the whole app to about 19 seconds.

## Decision

In the load test setup, the API waits 2 seconds for the database and nginx waits 4 seconds for the API. The API gives up
first, so that nginx doesn't treat healthy instances as failed when the database is down. nginx repeats reads on one other instance
and never repeats writes that may have been saved.

## Consequences

- A frozen instance slows down a small share of the requests by about 4 seconds instead of blocking the whole app.
- A write that hits a failing instance returns an error. The apps can send it again with the same idempotency key.
- Short database stalls cause errors that longer timeouts would hide.
- The live app keeps the default timeouts because its database needs time to start after a pause.
