# Connection pooling

Measured on 2026-12-23 with 400 users and the same data and traffic mix as the [baseline](baseline.md). Users start
within one second instead of all at once.

## Setups

| Setup     | API pool limit | Connections to PostgreSQL                     |
| --------- | -------------- | --------------------------------------------- |
| Default   | 100            | Direct, up to 100                             |
| Limited   | 20             | Direct, up to 20                              |
| PgBouncer | 100            | Through PgBouncer, transaction mode, up to 20 |

## Results

Median of three 2-minute runs by job feed p95:

| Setup     | Requests/s | Feed p95 (ms) | Job p95 (ms) | Write p95 (ms) | Failed | Postgres CPU | API CPU |
| --------- | ---------- | ------------- | ------------ | -------------- | ------ | ------------ | ------- |
| Default   | 379.2      | 516           | 508          | 1,545          | 0.1%   | 143%         | 56%     |
| Limited   | 410.2      | 43            | 41           | 73             | 0.0%   | 78%          | 69%     |
| PgBouncer | 411.4      | 25            | 25           | 33             | 0.0%   | 58%          | 42%     |

| Setup     | Feed p95 in each run (ms) | New connections | Refused connections |
| --------- | ------------------------- | --------------- | ------------------- |
| Default   | 895, 36, 516              | 7,289           | 303                 |
| Limited   | 26, 57, 43                | 221             | 0                   |
| PgBouncer | 34, 25, 25                | 351             | 0                   |

![Requests, CPU, database connections, response times, failed requests and memory for the three setups](connection-pooling-dashboard.png)

## Findings

- With the default pool, two of three runs reached PostgreSQL's limit of 100 connections. Refused connections, reconnects
  and slow responses followed.
- With at most 20 connections, all targets are met and the API returned no 5xx responses.
- With one API instance, PgBouncer and the limited pool perform about the same. The setups ran one after the other, so
  the small difference between them isn't conclusive.
- PgBouncer used about 12% of one CPU and 10 MB of memory.
- One API instance handled 411 requests per second, above the 10× peak of 230 in the [system design](../system-design.md).

## Next step

Run three API instances behind a load balancer, with PgBouncer sharing 20 database connections between them.
