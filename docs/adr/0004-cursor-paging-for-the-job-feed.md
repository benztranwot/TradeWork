# 4. Cursor paging for the job feed

**Status:** Accepted

## Context

With an index, `OFFSET` still reads every skipped row: 3,348 blocks for page 1,001 compared with 25 for the first page.
New jobs also shift the pages, so a pro who scrolls can see the same job twice.

## Decision

The job feed returns the ID of its last job as `nextCursor`. The next request sends it back as `cursor` and gets the
jobs after it. My jobs and My bids keep page numbers because those lists are short.

## Consequences

- Every page costs about the same.
- New and awarded jobs don't repeat or hide other jobs while scrolling.
- The feed can't jump to a page number. The app only loads the next page.
