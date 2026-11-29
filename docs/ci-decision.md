# CI decision: parallel API tests

Measured on the same 290 runs every time (58 API tests x 5 repeats).

| Candidate | Workers | Time (s) | Failed | Flaky | Verdict |
|---|---|---|---|---|---|
| Serial baseline | 1 |  |  |  |  |
| Parallel, no fix | 4 |  |  |  |  |
| Parallel + 2 retries | 4 |  |  |  |  |
| IMMEDIATE transactions | 4 |  |  |  |  |
| IMMEDIATE + hash before transaction | 4 |  |  |  |  |
| Same fix, 8 workers | 8 |  |  |  |  |

## Root cause

## Decision
- Fix:
- CI workers:
- CI retries:
- Required check:
