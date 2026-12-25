# 9. Rate limits per user

**Status:** Accepted

## Context

One account that places bids as fast as it can uses all the CPU time of the database and slows down every other user.
Sign-in and sign-up already have a limit per address.

## Decision

Each user can post 10 jobs and place 20 bids per minute. The API checks the limits after authentication and before any
database work, with the rate limiter that is built into ASP.NET Core. Requests over the limit get status 429 and a
`Retry-After` header.

The limits count per user and not per address, because people in the same office or home share an address. Sign-in and
sign-up keep their limit per address, because the user isn't known yet.

Each API instance keeps its own counters in memory. Counters in Redis would be exact across instances, but every limited
request would need Redis, and the API would need a rule for when Redis is down.

## Consequences

- One account can't use up the capacity that all users share.
- With three instances, a user can send up to three times the limit.
- The counters are lost when an instance restarts.
- Retries of a request count toward the limit.
- The limits don't protect against an attack from many accounts or addresses.
