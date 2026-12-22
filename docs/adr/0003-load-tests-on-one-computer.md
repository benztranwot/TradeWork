# 3. Load tests on one computer

**Status:** Accepted

## Context

The live app runs on free plans that sleep when idle and have usage limits, so load tests there would be unreliable and
use up the quota.

## Decision

Run load tests locally in Docker, with fixed CPU and memory limits and the same data for every run.

## Consequences

- Free and repeatable.
- Results are comparable before and after a change.
- Results don't represent the performance of the live app.
