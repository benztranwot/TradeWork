# 5. PgBouncer for database connections

**Status:** Accepted

## Context

Each API instance opens up to 100 connections by default, and PostgreSQL accepts 100 in total. One instance already
reaches that limit at 400 users. A limit per instance fixes it but has to be recalculated whenever the number of
instances changes.

## Decision

The load test setup runs PgBouncer in transaction mode between the API and PostgreSQL, with 20 database connections.

## Consequences

- API instances can be added without raising the number of database connections.
- PgBouncer is one more service to run and a single point of failure.
- The API can't rely on session state, such as temporary tables or `LISTEN`, across transactions.
- The live app still connects directly because it runs one instance with little traffic.
