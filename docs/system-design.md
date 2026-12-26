# System design

## Requirements

- Clients post jobs, compare bids and hire one pro.
- Pros browse open jobs, filter them by trade and send one bid per job.
- After a hire, both sides see each other's contact details.
- A job never has more than one accepted bid.
- Retrying a request never creates a second job or bid.

## Capacity estimate

| Assumption                | Value  |
| ------------------------- | ------ |
| Daily active users        | 10,000 |
| Requests per user per day | 20     |
| New jobs per day          | 500    |
| Bids per job              | 5      |
| Job size                  | 1 KB   |
| Bid size                  | 0.5 KB |

| Estimate                | Calculation                         | Value   |
| ----------------------- | ----------------------------------- | ------- |
| Requests per day        | 10,000 × 20                         | 200,000 |
| Average requests/second | 200,000 ÷ 86,400                    | 2.3     |
| Peak requests/second    | 10 × average                        | 23      |
| Writes per day          | 500 jobs + 2,500 bids               | 3,000   |
| Reads per write         | 197,000 ÷ 3,000                     | 66      |
| New data per year       | (500 × 1 KB + 2,500 × 0.5 KB) × 365 | 640 MB  |

The workload is small and read-heavy, so read performance comes first.

## Architecture

```mermaid
flowchart LR
    phone[Phone app] --> api[API on Render]
    browser[Browser] --> web[Web app on Azure]
    browser --> api
    api --> db[(PostgreSQL on Neon)]
```

The API keeps no sessions and authenticates requests with signed JWTs, so it can run as several instances.
[Rate limits](perf/rate-limits.md) stop one account from slowing down the app for everyone. Each instance counts separately.
[Security](security.md) lists the other protections and the known limits.

## Performance targets

| Requests                      | Target       |
| ----------------------------- | ------------ |
| Job feed                      | p95 < 200 ms |
| Job details                   | p95 < 150 ms |
| Post a job, bid, accept a bid | p95 < 300 ms |
| Error rate                    | < 1%         |

## Expected bottlenecks

The [baseline](perf/baseline.md) confirmed the job feed as the first bottleneck.
[Indexes and cursor paging](perf/feed-index.md) removed it, and [connection pooling](perf/connection-pooling.md) removed the
next one, the database connection limit. [Three API instances](perf/load-balancer.md) almost removed API throttling.
A [cache for the job feed](perf/feed-cache.md) raised the limit from about 1,500 to about 5,400 users.
Less [CPU time per request](perf/cpu-time.md) raised throughput by 46%, from about 5,150 to about 7,500 requests per second in
tests on the same night.
[Short timeouts](perf/failover.md) keep one frozen API instance from slowing down the whole app.

| Area         | Reason                                                                                                                     |
| ------------ | -------------------------------------------------------------------------------------------------------------------------- |
| API CPU      | All three instances are close to their CPU limit at about 7,500 requests per second                                        |
| Availability | PgBouncer and nginx are each a single point of failure, and switching to the [standby database](perf/replica.md) is manual |

## Scaling plan

| Traffic | Peak requests/second | Changes                                                            |
| ------- | -------------------- | ------------------------------------------------------------------ |
| Current | 23                   | One API instance, one database                                     |
| 10×     | 230                  | Indexes, connection pooler, load balancer with three API instances |
| 100×    | 2,300                | Cache for the job feed                                             |

## Out of scope

| Tool          | Reconsider when                                       |
| ------------- | ----------------------------------------------------- |
| Kubernetes    | There are too many instances to manage by hand        |
| Message queue | Slow work, such as sending emails, delays responses   |
| Sharding      | One database can't hold the data or handle the writes |
| Microservices | Separate teams need to release independently          |
