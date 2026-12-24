# Feed indexes and cursor paging

Measured on 2026-12-23 with the same setup, data and traffic mix as the [baseline](baseline.md).

## Change

- Two indexes on open jobs match the feed's sort order, one for all trades and one per trade.
- The feed continues after the last job shown instead of skipping rows with `OFFSET`.
- `jobs.client_id` and `bids.pro_id` have indexes for My jobs and My bids.

## Query cost

8 KB blocks read for one feed request with 200,000 jobs:

| Version            | First page | Page 1,001 |
| ------------------ | ---------- | ---------- |
| No index, `OFFSET` | 25,187     | 25,187     |
| Indexes, `OFFSET`  | 25         | 3,348      |
| Indexes and cursor | 25         | 29         |

## Load test

Median of three 2-minute runs by job feed p95:

| Users | Version  | Requests/s | Feed p95 (ms) | Job p95 (ms) | Write p95 (ms) | Failed | Postgres CPU | API CPU |
| ----- | -------- | ---------- | ------------- | ------------ | -------------- | ------ | ------------ | ------- |
| 10    | Baseline | 6.4        | 2,339         | 89           | 293            | 0.0%   | 164%         | 6%      |
| 10    | Indexed  | 10.4       | 17            | 16           | 32             | 0.0%   | 6%           | 7%      |
| 50    | Baseline | 7.0        | 15,754        | 202          | 851            | 0.0%   | 201%         | 6%      |
| 50    | Indexed  | 52.0       | 23            | 19           | 50             | 0.0%   | 21%          | 22%     |
| 200   | Indexed  | 195.3      | 123           | 108          | 594            | 0.0%   | 88%          | 73%     |

![Requests, CPU, database connections and response times across the three rounds](feed-index-dashboard.png)

## Findings

- At 50 users the feed p95 fell from 15,754 to 23 ms, and all targets are met.
- PostgreSQL CPU at 50 users fell from 201% to 21% with seven times the requests.
- 200 users is not stable. Writes miss their 300 ms target, and one of the three runs slowed down to 103 requests per
  second with a feed p95 of 3,064 ms and 0.4% failed requests.
- The failed requests hit PostgreSQL's limit of 100 connections. In a separate one-minute run, the API opened more than
  25 new connections per second, and limiting its pool to 20 connections removed the errors.

## Next step

Limit the number of database connections. The results are in [Connection pooling](connection-pooling.md).
