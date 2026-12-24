# 2. Page numbers first

**Status:** Replaced for the job feed by [4. Cursor paging](0004-cursor-paging-for-the-job-feed.md)

## Context

Lists load 20 items at a time. `OFFSET` paging is simple but slows down on later pages. Keyset paging stays fast but
adds complexity.

## Decision

Start with page numbers and `OFFSET`. Switch to keyset paging if load tests show that later pages miss their target.

## Consequences

- Less code in the first version.
- Later pages are expected to slow down as the number of jobs grows.
- Switching later changes the API's paging parameters.
