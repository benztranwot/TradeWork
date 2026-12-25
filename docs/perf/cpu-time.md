# CPU time per request

The [feed cache](feed-cache.md) left the API instances and PostgreSQL at their CPU limits at about the same load. This step
reduces the CPU time that each request needs, first in both of them and then in nginx. Measured on 2026-12-25.

**Result:** throughput within the targets rose from about 5,150 to about 7,500 requests per second (+46%) on the same CPU
limits.

| Version                  | Largest size that passed at least 2 of 3 runs | Requests/s | Feed p95 (ms) |
| ------------------------ | --------------------------------------------- | ---------- | ------------- |
| Before                   | 5,100 users                                   | 5,150      | 62 to 67      |
| API and database changes | 6,300 users                                   | 6,400      | 71 to 76      |
| And nginx connections    | 7,500 users, the largest size tested          | 7,500      | 92 to 108     |

With all changes, 6,900 users (about 7,000 requests per second) is the largest size that passed all three runs, with a feed
p95 of 72 to 76 ms.

## Setup

- Traffic: 70% feed pages, 20% job details, 8% bids, 2% new jobs with a bid and a hire. Each simulated user sends about one
  request per second. The average response is 3.3 KB.
- CPU limits: three API instances with 1 CPU each, PostgreSQL with 2, and nginx, PgBouncer and Redis with 1 each.
- Computer: Intel Core i5-13400F. k6 runs on the same computer.
- All versions were measured on the same night, with the same data as the [baseline](baseline.md).

## API and database

| Finding                                                           | Change                                                      |
| ----------------------------------------------------------------- | ----------------------------------------------------------- |
| PostgreSQL spent about two thirds of its query time planning      | Npgsql prepares repeated statements (`Max Auto Prepare=20`) |
| Cached feed pages were read from JSON and written to JSON again   | The cache holds the response as ready-to-send JSON          |
| Each feed request asked Redis, even for a page that was just read | Each instance keeps a page in memory for 1 second           |
| Npgsql wrote a log entry for every query                          | Only warnings and errors are logged                         |

Npgsql prepares statements through PgBouncer, which has supported them in transaction mode since version 1.21.

Three 2-minute runs for each size. A run passes when it meets all [targets](../system-design.md).

| Version | Users | Requests/s          | Feed p95 (ms)       | Job p95 (ms)        | Write p95 (ms)      | Runs passed |
| ------- | ----- | ------------------- | ------------------- | ------------------- | ------------------- | ----------- |
| Before  | 4,500 | 4,593, 4,604, 4,592 | 54, 46, 51          | 55, 51, 55          | 80, 77, 80          | 3 of 3      |
| Before  | 4,800 | 4,888, 4,877, 4,891 | 55, 58, 51          | 57, 72, 63          | 82, 127, 103        | 3 of 3      |
| Before  | 5,100 | 5,163, 5,135, 5,156 | 67, 62, 62          | 90, 113, 84         | 198, 300, 181       | 2 of 3      |
| Before  | 5,400 | 5,332, 5,193, 5,351 | 78, 77, 74          | 175, 244, 157       | 469, 690, 393       | 0 of 3      |
| After   | 6,000 | 3,155, 6,113, 6,107 | 4,908, 64, 59       | 4,939, 71, 84       | 4,702, 83, 103      | 2 of 3      |
| After   | 6,300 | 6,402, 6,382, 6,394 | 71, 76, 75          | 80, 86, 82          | 98, 109, 99         | 3 of 3      |
| After   | 6,600 | 6,020, 6,662, 6,673 | 362, 80, 89         | 470, 89, 100        | 506, 116, 124       | 1 of 3      |
| After   | 6,900 | 5,235, 4,075, 2,835 | 4,217, 5,135, 6,433 | 4,324, 5,135, 6,450 | 3,113, 4,853, 5,918 | 0 of 3      |

![Requests, CPU, database connections, response times, failed requests, memory and feed requests without a database query](cpu-time-dashboard.png)

From left to right: the previous version with 5,100 and 5,400 users, then the new version with 6,000 and 6,300 users.

- CPU time per request fell by 43% in PostgreSQL and by 24% in the API, comparing 5,100 users before with 6,300 after.
- At 6,300 users, PostgreSQL uses about 135% of its 200%. At 5,100 users it used about 192% before the change.
- nginx became the next limit. In the failed runs with 6,900 users it used up to 96% of its CPU while the API instances
  were partly idle and answered 95% of the feed requests within 42 ms. Most of its CPU time was spent in the operating
  system.
- Near the limit, a run could collapse instead of slowing down gradually. This happened once with 6,000 users.

## nginx connections

nginx kept up to 256 idle connections to the API instances and closed the rest, so it kept opening new ones under load. It
now keeps up to 2,048. Two 40-second runs for each setting, with 6,900 users:

| Idle connections | New connections   | nginx CPU per request | Feed p95 (ms) |
| ---------------- | ----------------- | --------------------- | ------------- |
| 256              | 43,591 and 41,248 | 123 and 108 µs        | 3,012 and 214 |
| 2,048            | 1,340 and 1,497   | 90 and 90 µs          | 117 and 78    |

Three 2-minute runs for each size with 2,048 idle connections:

| Users | Requests/s          | Feed p95 (ms) | Job p95 (ms)  | Write p95 (ms) | Failed requests      | Runs passed |
| ----- | ------------------- | ------------- | ------------- | -------------- | -------------------- | ----------- |
| 6,600 | 6,693, 6,715, 6,680 | 69, 67, 74    | 84, 80, 84    | 116, 112, 113  | 0.96%, 0.50%, 0.59%  | 3 of 3      |
| 6,900 | 6,973, 6,981, 6,994 | 76, 72, 72    | 93, 90, 88    | 135, 129, 125  | 0.80%, 0.87%, 0.95%  | 3 of 3      |
| 7,200 | 7,174, 7,254, 7,251 | 116, 84, 79   | 158, 102, 98  | 223, 154, 146  | 1.34%, 0.83%, 0.74%  | 2 of 3      |
| 7,500 | 7,524, 7,479, 7,513 | 103, 108, 92  | 129, 143, 118 | 185, 215, 189  | 0.995%, 1.11%, 0.83% | 2 of 3      |

![Requests, CPU, database connections, response times, failed requests, memory and feed requests without a database query](nginx-connections-dashboard.png)

From left to right: 6,600 and 6,900 users, then 7,200 and 7,500 users.

- No run collapsed, and nginx stayed at or below 70% of its CPU.
- At 7,500 users the API instances use 267% to 285% of their 300%, more of their limit than any other container.
- The two runs that missed a target had more than 1% failed requests. One of them also missed the job target.

## Limitations

- The previous version reached 5,400 users in the [feed cache](feed-cache.md) test and 5,100 here. Results vary between
  days, so only versions measured on the same night are compared.
- k6 shares the computer with all containers and may affect the largest sizes.
- Some connections were refused when all users connected within one second. This accounts for most failed requests, so the
  error target may be missed before the API reaches its limit.
- Sizes above 7,500 users weren't tested.

## Trade-off

A new job can appear in the feed up to 6 seconds late instead of 5.

## Next step

Add a PostgreSQL replica as a standby. It is for availability and not for speed, because the database has spare CPU.
