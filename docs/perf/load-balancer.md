# Load balancer

Measured on 2026-12-24 with the same data and traffic mix as the [baseline](baseline.md). nginx passes requests to one or
three API instances, which share 20 database connections through PgBouncer. Each instance is limited to 1 CPU.

## Results

Median of three 2-minute runs by job feed p95:

| Users | API instances | Requests/s | Feed p95 (ms) | Job p95 (ms) | Write p95 (ms) | Failed | Postgres CPU | API CPU (total) |
| ----- | ------------- | ---------- | ------------- | ------------ | -------------- | ------ | ------------ | --------------- |
| 800   | 1             | 809.0      | 99            | 97           | 135            | 0.0%   | 112%         | 70%             |
| 800   | 3             | 823.5      | 21            | 20           | 29             | 0.0%   | 84%          | 92%             |
| 1,200 | 1             | 1,195.7    | 178           | 176          | 291            | 0.0%   | 141%         | 80%             |
| 1,200 | 3             | 1,216.7    | 102           | 104          | 196            | 0.0%   | 148%         | 136%            |

Share of 100 ms CPU periods throttled at the container limit, and the spread between runs:

| Users | API instances | Feed p95 in each run (ms) | API throttled | Postgres throttled |
| ----- | ------------- | ------------------------- | ------------- | ------------------ |
| 800   | 1             | 111, 77, 99               | 16% to 30%    | 6% to 10%          |
| 800   | 3             | 21, 20, 22                | 0% to 2%      | 4% to 5%           |
| 1,200 | 1             | 178, 191, 23              | 20% to 38%    | 1% to 28%          |
| 1,200 | 3             | 136, 102, 63              | 1% to 3%      | 16% to 31%         |

![Requests, CPU, database connections, response times, failed requests and memory for all runs](load-balancer-dashboard.png)

From left to right: 1,200 users with one and three instances, then 800 users with three and one.

## Findings

- At 800 users, every run with three instances was faster than every run with one.
- At 1,200 users the runs overlap, and the fastest one used a single instance. The result isn't conclusive.
- Three instances almost removed API throttling. At 1,200 users, the two fastest runs are the two with the least
  PostgreSQL throttling, which points to database CPU as the next limit.
- PostgreSQL used 88% to 148% CPU for about the same work at 1,200 users, and more with one instance than with three at
  800 users. The cause is unknown, so part of the difference between the setups may come from the test machine.
- The API returned no 5xx responses. The failed requests were bids rejected with 409.
- Database connections stayed at about 21, including the one used for monitoring.
- In a separate 45-second run with 400 users, one of three instances was killed. One of 18,660 requests failed.
- With nginx's default connection reuse, 10,183 requests failed in a 60-second trial with 1,600 users and one instance
  because nginx ran out of ports. With `keepalive 256`, 11 failed.

## Next step

Increase the number of users until a target is missed, then reduce the database work with a cache.
