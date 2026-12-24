# 6. nginx as the load balancer

**Status:** Accepted

## Context

One API instance reaches its CPU limit in bursts at 800 users, and the app is down whenever that instance is. The API keeps
no sessions in memory, so any instance can serve any request.

## Decision

The load test setup runs three API instances behind nginx, which passes requests to them in turn. nginx looks up the
instances through Docker's DNS, so their number can change without editing its configuration.

## Consequences

- When an instance stops, nginx sends its requests to the others.
- nginx is one more service to run and a single point of failure.
- The sign-in rate limit is counted per instance, so three instances allow three times as many attempts.
- The live app still runs one instance without nginx because it has little traffic.
