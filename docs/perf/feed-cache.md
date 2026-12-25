# Feed cache

Measured on 2026-12-24 with the same data and traffic mix as the [baseline](baseline.md). Three API instances run behind
nginx. Job feed pages are kept in Redis for 5 seconds.

## Search for the limit

The number of users was doubled until a target was missed, then the gap was halved until it was 300 users. Each size ran
once for 60 seconds.

| Setup         | Last size within the targets | First size that missed one |
| ------------- | ---------------------------- | -------------------------- |
| Without cache | 1,500                        | 1,800                      |
| With cache    | 5,700                        | 6,000                      |

## Confirmation

Three 2-minute runs for each size. A run passes when it meets all [targets](../system-design.md).

| Setup         | Users | Feed p95 (ms) | Job p95 (ms)  | Write p95 (ms) | Runs passed | Postgres CPU | API CPU (total) |
| ------------- | ----- | ------------- | ------------- | -------------- | ----------- | ------------ | --------------- |
| Without cache | 1,500 | 97, 240, 109  | 95, 239, 104  | 235, 533, 237  | 2 of 3      | 153% to 170% | 156% to 165%    |
| Without cache | 1,800 | 265, 324, 330 | 261, 322, 324 | 739, 861, 807  | 0 of 3      | 188% to 205% | 178% to 189%    |
| With cache    | 5,400 | 76, 75, 63    | 88, 182, 102  | 180, 489, 236  | 2 of 3      | 207%         | 293% to 301%    |
| With cache    | 5,700 | 97, 99, 96    | 220, 229, 225 | 554, 608, 612  | 0 of 3      | 208% to 209% | 299% to 300%    |

![Requests, CPU, database connections, response times, failed requests, memory and feed requests without a database query for all runs](feed-cache-dashboard.png)

From left to right: the runs without the cache, then the runs with it.

## Findings

- The limit rose from about 1,500 to about 5,400 users, or from 1,500 to 5,400 requests per second.
- 99% of the feed requests didn't run their own database query. Most pages came from Redis, and some requests shared a
  lookup that another request on the same instance had already started.
- Without the cache, database CPU is the limit. With it, the API instances and the database reach their CPU limits at about
  the same load, so more capacity in only one of them has little effect.
- At the new limit, the feed stays under 100 ms. Job details and writes, which aren't cached, miss their targets first.
- StackExchange.Redis 2.7.27, the version the caching package depends on, froze single instances for 1 to 2 seconds. With
  2.13.17, no request took longer than 100 ms in two 40-second runs with 1,200 users.
- In a separate run with 400 users, Redis was stopped for 12 seconds. The slowest request took 1.6 seconds and none failed
  because of it.
- nginx allowed 4,096 connections, which is too few for this many users. The limit is now 32,768.

## Limitations

- From 4,800 users, some connections were refused before they reached the API. k6 runs on the same computer and opens them
  within one second. Less than 1% of the requests failed in the confirmation runs.
- Docker's clock was set back about every 30 seconds. PgBouncer measures waiting times with that clock and ended waiting
  queries with `query_wait_timeout`. These errors affected at most 0.2% of the requests in a run.

## Next step

Reduce the API CPU time per request, then the database work for job details and writes.
