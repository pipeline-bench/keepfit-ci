# Keep Fit – API Test Automation (Playwright + JavaScript)

Automated tests for the **Keep Fit REST API** (FastAPI), written with **Playwright Test** in JavaScript.
The tests use Playwright's `request` context – no browser is needed – and the **service object pattern**
(the API version of the Page Object Model): each area of the API has one service class, and the specs only call its methods.

| Suite | File | What it covers |
|---|---|---|
| 00 Health | `tests/00-health.spec.js` | Health endpoint, response time, OpenAPI schema, Swagger docs, unknown endpoint (smoke) |
| 01 Auth | `tests/01-auth.spec.js` | Register, duplicate username / email, validation, login with username or email, wrong password, guest access, guest upgrade, `/auth/me` |
| 02 Profile | `tests/02-profile.spec.js` | Profile defaults, BMI / BMR / TDEE, partial update, ranges, step calories recalculated, public calorie calculator, goals, safe minimum |
| 03 Steps | `tests/03-steps.spec.js` | Distance and calories from the formula, preview, same-day update, history order and filter, delete, future date, ranges, summary and streak |
| 04 Diet plans | `tests/04-diet-plans.spec.js` | Breakfast / lunch / dinner for every day, targets and 30/40/30 split, title, manual and vegetarian plans, 1–21 days, CRUD, meals |
| 05 Security | `tests/05-security.spec.js` | Token required, invalid token, data isolation between users, known issue in the guest upgrade |

## Project structure
```
keepfit-api-tests/
├── config/
│   ├── playwright.config.js   Playwright settings (base URL, one worker, reports)
│   └── env.js                 API URL and endpoints (reads url/url.json, env overrides)
├── url/
│   └── url.json               All API endpoints in one place
├── services/                  Service objects (*.js) – one class per API area
│   ├── BaseService.js         Token header, GET/POST/PUT/PATCH/DELETE helpers, path builder
│   ├── AuthService.js
│   ├── ProfileService.js
│   ├── StepsService.js
│   └── DietPlanService.js
├── tests/                     Test specs (*.spec.js)
├── utils/
│   ├── fixtures.js            Custom fixtures: services, a new user per test, logged-in services
│   ├── testData.js            Unique users, profile / plan / meal data, UTC dates
│   ├── calculations.js        Expected BMI, BMR, TDEE, targets, calories (same formulas as the backend)
│   ├── validators.js          Response shape, 422 validation and error-message checks
│   └── globalSetup.js         Checks the API is running before the tests start
└── package.json
```

## Requirements
- Node.js 18+
- The Keep Fit app running locally (`bash start.sh` in the `keepfit` folder) – API: http://127.0.0.1:8000 (docs: `/docs`)

## Quick commands
```bash
# --- 1. Install (first time only) ---
npm install                 # installs @playwright/test (no browser download needed for API tests)

# --- 2. Start the Keep Fit app (in another terminal) ---
cd ~/Desktop/keepfit && bash start.sh

# --- 3. Run tests ---
npm test                    # all suites
npm run test:health         # one suite: health | auth | profile | steps | diet | security

# --- 4. Report ---
npm run report              # opens the HTML report (reports/html-report); Ctrl+C to stop it
```

Different API URL? `API_URL=http://localhost:8000 npm test`

## Design notes
- **Service objects:** specs never build HTTP requests; they call `api.steps.log()`, `api.diet.create()`, ...
- **Endpoints:** every path lives in `url/url.json`; `BaseService.path('dietPlan', { id })` fills in the ids.
- **Test data:** every test registers its own unique user (`utils/fixtures.js`), so tests are independent.
- **Expected values:** calories, BMI, BMR, TDEE, calorie targets and macros are calculated in `utils/calculations.js`
  with the same formulas and the same Python-style rounding as the backend.
- **Dates in UTC:** the API decides "today" in UTC (Django `TIME_ZONE = "UTC"`), so the tests build dates in UTC too.
- **Workers = 1:** the app uses one SQLite database, so tests run one at a time.

## Known issue found by the tests
**Guest upgrade accepts an email that is already registered** (`05-security.spec.js › Security – known issue`).
`POST /api/auth/register` rejects an email that already exists, but `POST /api/auth/upgrade` does not check it.
A guest can upgrade with another user's email, so two accounts share one email – and logging in with that email
opens the *older* account. The test is marked with `test.fail()`: it is reported as an expected failure today and
will turn red as a reminder once the API is fixed (then remove `test.fail()`).

Suggested fix in `backend/api/routers/auth.py › upgrade_guest`:
```python
if data.email and User.objects.filter(email__iexact=data.email).exclude(id=user.id).exists():
    raise HTTPException(400, "An account with this email already exists. Please log in.")
```

## CI investigation – command checklist

Prepared before the recording so every run uses exactly the same command. Run them in order.

```shell
# 1  PyCharm terminal (repository root): new branch
git switch -c ci/parallel-api-tests

# 2  Terminal app: start the API and keep its log
cd ~/Desktop/keepfit-ci/backend && .venv/bin/python -m uvicorn api.main:app --port 8000 --reload 2>&1 | tee /tmp/api.log

# 3  PyCharm terminal: go to the API tests
cd keepfit-api-tests

# 4  Serial baseline (290 runs)
npx playwright test -c config/playwright.config.js --repeat-each=5

# 5  Parallel, 4 workers (no fix) – also used again after each code change
npx playwright test -c config/playwright.config.js --repeat-each=5 --workers=4 --fully-parallel

# 6  Where the server errors come from
grep "routers/" /tmp/api.log | sort | uniq -c

# 7  Parallel with 2 retries
npx playwright test -c config/playwright.config.js --repeat-each=5 --workers=4 --fully-parallel --retries=2

# 8  Parallel, 8 workers
npx playwright test -c config/playwright.config.js --repeat-each=5 --workers=8 --fully-parallel

# 9  Commit and push the branch (from the repository root)
cd .. && git add -A && git commit -m "Parallel API tests in CI" && git push -u origin HEAD

# 10 Open the pull request and watch the check
gh pr create --fill
gh pr checks --watch

# 11 Open the pull request in the browser
gh pr view --web

# 12 Merge after the required check passes
gh pr merge --squash --delete-branch

# 13 Verify on main (290 runs with the merged config)
git switch main && git pull
cd keepfit-api-tests && npx playwright test -c config/playwright.config.js --repeat-each=5
```
