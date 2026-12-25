# Rate limits

Each user can post 10 jobs and place 20 bids per minute. Further requests get `429 Too Many Requests` with a `Retry-After`
header before they reach the database. Measured on 2026-12-25.

**Result:** one account tried to place 3,000 bids per second for 30 seconds. With the limits, the p95 of
other users' bids stayed at 5 to 6 ms. Without the limits, it rose to between 919 and 1,154 ms and the database reached its
CPU limit.

## Setup

- Other users: 300 requests per second for 65 seconds, 75% feed pages and 25% job details, plus 3 bids per second from 20
  accounts.
- Burst: one account places bids on random open jobs from second 20 to second 50.
- CPU limits: three API instances with 1 CPU each, PostgreSQL with 2, and nginx, PgBouncer and Redis with 1 each.
- Computer: Intel Core i5-13400F. k6 runs on the same computer.
- Six runs, alternating between the two setups. Before each run, the API restarts, gets 15 seconds
  of warm-up traffic and the test data is reset.

```sh
JOB_POSTS_PER_MINUTE=10 BIDS_PER_MINUTE=20 docker compose -f docker-compose.perf.yml up -d --build
k6 run perf/spike.js
```

Without the two variables, the limits are too high to have an effect.

## Results

Response times of the other users during the burst, for each of the three runs:

| Setup          | Feed p95 (ms) | Job p95 (ms)  | Bid p95 (ms)    | [Targets](../system-design.md) met |
| -------------- | ------------- | ------------- | --------------- | ---------------------------------- |
| With limits    | 2, 2, 2       | 2, 2, 2       | 6, 5, 5         | All                                |
| Without limits | 52, 53, 37    | 335, 396, 399 | 919, 929, 1,154 | Feed only                          |

Bids from the account that caused the burst, and CPU use while it lasted:

| Setup          | Saved                  | Rejected               | PostgreSQL CPU   | API CPU (3 instances) |
| -------------- | ---------------------- | ---------------------- | ---------------- | --------------------- |
| With limits    | 60, 60, 60             | 89,942, 89,942, 89,942 | 4%, 4%, 3%       | 113%, 121%, 118%      |
| Without limits | 44,102, 46,629, 47,215 | 0, 0, 0                | 198%, 195%, 200% | 251%, 242%, 213%      |

![Requests, CPU, database connections, response times, failed and rate-limited requests, memory, feed requests without a database query and replica delay](rate-limits-dashboard.png)

The first, third and fifth bursts are with the limits, the others without them.

- No request from the other users failed in any run.
- In the third run without the limits, bids still missed their target by 1 ms in the 15 seconds after the burst.
- Without the limits, k6 couldn't keep up 3,000 bids per second because 1,000 of them were already waiting for a response.
  About 1,800 per second were answered, and about 15% of those were for a job the account had already bid on.

## Limitations

- Each API instance counts separately, so three instances accept up to three times the limit. That is why 60 bids were
  saved. The live app has one instance.
- The counters start again every minute and after a restart. A user can send two full limits in a short time around the
  start of a new minute.
- Rejecting a request still costs API CPU time, because the API checks who sent it first.
- The limits stop a single account. They don't protect against an attack from many accounts or addresses.
- Only the bid limit was tested under load. An integration test covers the limit for posting jobs.

## Next step

A failover test under load.
