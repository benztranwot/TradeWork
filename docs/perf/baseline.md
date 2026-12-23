# Baseline

Performance before any optimization, measured on 2026-12-22.

## Setup

- One API instance (1 CPU, 512 MB) and one PostgreSQL 16 database (2 CPUs, 1 GB)
- 20,000 users, 200,000 jobs and 1,000,000 bids
- Traffic: 70% job feed, 20% job details, 8% new bids, 2% post a job and hire
- Three 2-minute runs per user count, with a 1-second pause between each user's requests
- The table shows the run with the median job feed p95
- Data created by the runs was not removed between them; it added 0.1% more rows in total

## Results

Response times are p50 / p95 / p99.

| Users | Requests/s | Feed (ms)               | Job (ms)       | Write (ms)        | Failed | Postgres CPU | API CPU |
| ----- | ---------- | ----------------------- | -------------- | ----------------- | ------ | ------------ | ------- |
| 1     | 1.0        | 57 / 92 / 126           | 13 / 17 / 18   | 27 / 32 / 33      | 0.0%   | 13%          | 2%      |
| 5     | 4.6        | 51 / 658 / 1,168        | 12 / 20 / 76   | 20 / 37 / 84      | 0.0%   | 59%          | 4%      |
| 10    | 6.4        | 726 / 2,339 / 3,417     | 13 / 89 / 152  | 53 / 293 / 361    | 0.0%   | 164%         | 6%      |
| 25    | 7.1        | 3,416 / 7,190 / 8,111   | 93 / 199 / 437 | 389 / 643 / 695   | 0.0%   | 200%         | 7%      |
| 50    | 7.0        | 9,042 / 15,754 / 17,393 | 92 / 202 / 975 | 490 / 851 / 1,361 | 0.0%   | 201%         | 6%      |

100% is one CPU, so the limits are 200% for PostgreSQL and 100% for the API.

| Target               | Highest user count that meets it |
| -------------------- | -------------------------------- |
| Job feed < 200 ms    | 1                                |
| Job details < 150 ms | 10                               |
| Writes < 300 ms      | 10                               |
| Errors < 1%          | 50                               |

![Requests, response times, database connections and CPU across the three rounds](baseline-dashboard.png)

## Findings

- Throughput levels off at about 7 requests per second, below the estimated peak of 23.
- PostgreSQL reaches its CPU limit at 25 users while the API averages below 10%.
- The job feed is the bottleneck. `jobs` has no index for it, so each request scans the whole table and sorts every open
  job to return 20.
- Job details and writes slow down at 25 users because they share the database CPU with the feed.
- Results vary between runs: the feed p95 at 10 users ranged from 1,398 to 2,470 ms.

## Next step

Add an index that matches the job feed's filter and sort order.
