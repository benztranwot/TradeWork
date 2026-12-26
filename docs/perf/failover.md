# Failover and soak test

What happens when an API instance or the database fails under load, and whether the setup stays stable for 30 minutes.
Measured on 2026-12-25.

**Result:** with short timeouts, a frozen API instance no longer slows down the whole app. The p95 during the failure fell
from about 19 seconds to between 75 and 130 ms. After a database crash, the app was available again in about 6 seconds and no
confirmed write was lost. Two 30-minute runs at about 3,600 requests per second met all targets. One had no server errors,
the other had 0.03% during a 4-second database stall.

## Setup

- Traffic: 70% feed pages, 20% job details, 8% bids, 2% new jobs with a bid and a hire. Each simulated user sends about one
  request per second.
- CPU limits: three API instances with 1 CPU each, both PostgreSQL servers with 2, and nginx, PgBouncer and Redis with 1
  each.
- Computer: Intel Core i5-13400F. k6 runs on the same computer.

| Setting                                         | Before        | After          |
| ----------------------------------------------- | ------------- | -------------- |
| nginx waits for a connection to an API instance | 60 s          | 1 s            |
| nginx waits for a response                      | 60 s          | 4 s            |
| nginx skips an instance                         | After 1 error | After 3 errors |
| nginx skips it for                              | 10 s          | 2 s            |
| The API waits for a database connection         | 15 s          | 2 s            |
| The API waits for a query                       | 30 s          | 2 s            |

nginx repeats a read on another instance after a timeout. It doesn't repeat a new job, bid or hire, because the first
instance may have saved it already.

## API instance failures

One of the three instances fails for 18 seconds while 1,500 users are active. Three 48-second runs for each row. Repeated
bids on the same job (status 409) don't count as failed.

| Failure | Settings | Requests               | Failed requests | p95 during the failure (ms) | Slowest request (ms)   |
| ------- | -------- | ---------------------- | --------------- | --------------------------- | ---------------------- |
| Frozen  | Before   | 46,181, 46,274, 45,795 | 0, 0, 0         | 19,053, 19,029, 19,303      | 19,190, 19,157, 19,501 |
| Frozen  | After    | 69,871, 69,713, 69,932 | 122, 85, 91     | 75, 130, 81                 | 3,972, 4,184, 3,979    |
| Killed  | After    | 74,552, 73,779, 74,653 | 0, 0, 2         | 8, 8, 8                     | 952, 1,432, 1,058      |
| Stopped | After    | 74,198, 74,137, 74,545 | 1, 0, 0         | 7, 5, 5                     | 1,014, 1,778, 997      |

- All failed requests are writes.
- With the new settings, the p99 while an instance is frozen is still about 3.9 seconds.
- A frozen instance still accepts connections, so nginx has to wait for the timeout before it notices.

## Database failure

The primary is killed while 300 users are active. A script promotes the [standby](replica.md) and points PgBouncer at it.

| Run | First write after the crash | API ready after the crash | Confirmed writes | Lost writes | Failed requests | Slowest request |
| --- | --------------------------- | ------------------------- | ---------------- | ----------- | --------------- | --------------- |
| 1   | 4.2 s                       | 6.1 s                     | 4,476            | 0           | 4.4%            | 3.9 s           |
| 2   | 4.2 s                       | 6.1 s                     | 4,582            | 0           | 4.0%            | 3.9 s           |
| 3   | 5.6 s                       | 6.0 s                     | 4,429            | 0           | 4.0%            | 3.9 s           |

- The runs last 52 seconds, and the failed requests are a share of the whole run.
- Before the change, some requests waited up to 15 seconds.

## 30 minutes at half load

Two runs with 3,500 users, about half of the [measured limit](cpu-time.md).

| Run | Requests  | Requests/s  | Feed p95 (ms) | Job p95 (ms) | Write p95 (ms) | Server errors | [Targets](../system-design.md) met |
| --- | --------- | ----------- | ------------- | ------------ | -------------- | ------------- | ---------------------------------- |
| 1   | 6,496,513 | About 3,600 | 21            | 25           | 35             | 2,060 (0.03%) | All                                |
| 2   | 6,507,134 | About 3,600 | 20            | 23           | 30             | 0             | All                                |

Memory of the three API instances in MB:

| Minute | Run 1         | Run 2         |
| ------ | ------------- | ------------- |
| 5      | 106, 132, 109 | 103, 100, 107 |
| 10     | 115, 121, 119 | 111, 110, 111 |
| 15     | 116, 125, 122 | 113, 111, 113 |
| 20     | 117, 127, 123 | 114, 113, 114 |
| 25     | 143, 146, 159 | 114, 112, 114 |
| 30     | 117, 124, 121 | 114, 113, 120 |

![Requests, CPU, database connections, response times, failed and rate-limited requests, memory, feed requests without a database query and replica delay](failover-dashboard.png)

API failures until 18:57, database failures until 19:02, then the two 30-minute runs from 19:02 and 19:53.
The short peaks between them are checks that aren't part of the results.

- API memory stayed level after minute 10. In run 1 it rose for a short time after the stall and went back down.
- In run 1, the database stopped answering for about 4 seconds at 19:27. All server errors come from this stall: 2,055
  requests got status 500 and 5 got status 504. The app recovered without help.
- k6 counted 54 more failed requests in run 1 (0.001%) that aren't in the counts of the API and nginx. Their cause wasn't
  recorded. In run 2, all failed requests were repeated bids.
- The cause of the stall wasn't found. All 20 database connections were in use, and neither PostgreSQL nor PgBouncer logged
  an error. Run 2 also recorded the state of the database and the computer every second, but the stall didn't happen again.

## Limitations

- A web browser was used on the same computer for a short time in both 30-minute runs. Throughput, response times and CPU use
  stayed within their usual range at those times. The stall in run 1 came more than a minute later.
- A database that is slow for more than 2 seconds now causes errors, where requests used to wait longer. The stall in
  run 1 shows this.
- The dashboard doesn't show the server errors of the stall. They all fell between two measurements, and the chart needs an
  earlier value to calculate a rate. The numbers above come from the counters themselves.
- Switching the database is manual. The time to notice the failure comes on top of the measured time.
- PgBouncer, nginx and Redis weren't stopped in this test. PgBouncer and nginx are each a single point of failure.
- The live app doesn't use these timeouts. Its free database pauses when idle and needs longer than 2 seconds to start.
