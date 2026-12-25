# 8. PostgreSQL replica as a standby

**Status:** Accepted

## Context

All jobs and bids are in one PostgreSQL server. The app is down whenever that server is. At the measured limit, the API
instances are closer to their CPU limit than the database, so the database needs a backup more than extra speed.

## Decision

The load test setup runs a second PostgreSQL server that copies the first one through streaming replication. It has the
same CPU and memory limits, so it can carry the full load. The API doesn't read from it. Switching is manual: the replica
is promoted and PgBouncer is pointed at it.

## Consequences

- The database can be replaced without restoring a backup.
- Replication is asynchronous, so the last few writes can be lost when the primary fails.
- The old primary must stay stopped after a switch. Otherwise two servers accept writes.
- The old primary has to be copied again from the new one before it can be used.
- The replica also copies mistakes, such as deleted rows, so it doesn't replace backups.
- Each write costs the primary some extra CPU time.
- The live app still runs one database.
