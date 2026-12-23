# 1. One API and one database

**Status:** Accepted

## Context

TradeWork has one developer and an estimated peak of 23 requests per second.

## Decision

Run one API and one PostgreSQL database instead of microservices.

## Consequences

- Simple to run, test and deploy.
- Accepting a bid updates the job and its bids in one transaction.
- All parts of the app are released together.
