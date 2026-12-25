# Standby database

A second PostgreSQL server copies the first one through streaming replication and can replace it. It is for availability
and not for speed: the API doesn't read from it. Measured on 2026-12-25.

**Result:** the standby doesn't change the throughput at about 7,000 requests per second. After a crash of the primary, the
app was available again in under 7 seconds with a scripted switch, and no confirmed write was lost.

## Setup

- Traffic: 70% feed pages, 20% job details, 8% bids, 2% new jobs with a bid and a hire. Each simulated user sends about one
  request per second.
- CPU limits: three API instances with 1 CPU each, both PostgreSQL servers with 2, and nginx, PgBouncer and Redis with 1
  each.
- Computer: Intel Core i5-13400F. k6 runs on the same computer.

## Cost under load

Three 2-minute runs with 6,900 users. A run passes when it meets all [targets](../system-design.md).

| Setup           | Requests/s          | Feed p95 (ms) | Job p95 (ms) | Write p95 (ms) | Failed requests     | Runs passed |
| --------------- | ------------------- | ------------- | ------------ | -------------- | ------------------- | ----------- |
| With standby    | 6,937, 6,971, 6,978 | 93, 84, 68    | 133, 100, 86 | 219, 123, 123  | 0.81%, 1.01%, 0.65% | 2 of 3      |
| Without standby | 6,996, 6,983, 6,965 | 70, 75, 73    | 78, 87, 88   | 102, 124, 136  | 0.58%, 0.75%, 0.78% | 3 of 3      |

![Requests, CPU, database connections, response times, failed requests, memory, feed requests without a database query and replica delay](replica-dashboard.png)

The first three runs are with the standby and the last three without it.

- Throughput differs by less than 1%.
- The failed run met all response time targets and missed the error target by 0.01 percentage points. The API returned no
  server errors in any run.
- The primary used 156%, 157% and 147% CPU with the standby and 141%, 159% and 150% without it. The difference is within
  the variation between runs. The standby used about 19% of one CPU.
- In samples taken every 5 seconds, the standby was at most 65 KB behind the primary.

## Switching to the standby

The primary was killed while 300 users were active. A script then promoted the standby and restarted PgBouncer with the
standby as its target. A separate client wrote one row at a time through PgBouncer and recorded each confirmed write.

```sh
docker compose -f docker-compose.perf.yml exec postgres-replica \
  sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT pg_promote()"'
DB_HOST=postgres-replica docker compose -f docker-compose.perf.yml up -d --no-deps pgbouncer
```

Without `--no-deps`, Docker Compose starts the old primary again and two servers accept writes.

| Run | First write after the crash | API ready after the crash | Confirmed writes | Lost writes |
| --- | --------------------------- | ------------------------- | ---------------- | ----------- |
| 1   | 5.7 s                       | 6.6 s                     | 4,408            | 0           |
| 2   | 5.9 s                       | 6.6 s                     | 4,413            | 0           |
| 3   | 6.2 s                       | 6.4 s                     | 4,317            | 0           |

- About 4 of these seconds are the restart of PgBouncer. The promotion takes less than 1 second.
- 5% to 7% of the k6 requests in the 55-second runs failed.
- Some requests waited up to 15 seconds before they finished.

## Limitations

- The switch is manual. The time to notice the failure and run the commands comes on top of the measured time.
- Replication is asynchronous, so the last few writes can be lost even though none were lost here.
- Only PgBouncer is switched. The migrations, the test data and the data reset before each load test still use the original
  primary, so the setup has to go back to it before the next load test.
- Both databases run on the same computer, so the standby doesn't protect against losing that computer.
- The switch wasn't tested near the throughput limit.

## Next step

Rate limiting for posting jobs and placing bids.
