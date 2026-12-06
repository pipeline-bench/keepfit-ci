# CI decision: parallel API tests

Measured on the same 290 runs every time (58 API tests x 5 repeats).

| Candidate | Workers | Time (s) | Failed | Flaky | Verdict                   |
|---|---|----------|--------|-------|---------------------------|
| Serial baseline | 1 | 61.1     | 0      | 0     | baseline                  |
| Parallel, no fix | 4 | 24.2     | 4      | 0     | rejected                  |
| Parallel + 2 retries | 4 | 24.4     | 0      | 3     | rejected, hides failures  |
| IMMEDIATE transactions | 4 | 60       | 0      | 0     | correct but slow          |
| IMMEDIATE + hash before transaction | 4 | 30.2     | 0      | 0     | chosen                    |
| Same fix, 8 workers | 8 | 22.2     | 0      | 0     | faster locally, not fo CI |

## Root cause
update_or_create in steps.py upgrades a read lock to a write lock;
SQLite rejects it under concurrent writes
## Decision
- Fix: IMMEDIATE transactions + hash passwords before the transaction
- CI workers:4
- CI retries:0
- Required check: api-tests on main
