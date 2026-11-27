# Keep Fit – UI Test Automation (Playwright + JavaScript)

End-to-end UI tests for the **Keep Fit** web app, written with **Playwright Test** in JavaScript
using the **Page Object Model (POM)**.

| Suite | File | What it covers |
|---|---|---|
| 00 Smoke | `tests/00-smoke.spec.js` | API health, landing page, protected-route redirects, no JS errors |
| 01 Login | `tests/01-login.spec.js` | Guest access, sign up, sign in (username / email), wrong password, sign out |
| 02 Dashboard | `tests/02-dashboard.spec.js` | Greeting, quick step entry, progress ring, stats, chart, diet card, body metrics, menu navigation |
| 03 Profile | `tests/03-profile.spec.js` | Save profile, BMI / BMR / TDEE, persistence, guest → member upgrade |
| 04 Diet plan | `tests/04-diet-plan.spec.js` | Calorie preview, auto / manual plans, breakfast-lunch-dinner, edit / add / delete meals, eaten toggle, delete plan |
| 05 Steps | `tests/05-steps.spec.js` | Live calorie preview, log / update / edit / delete entries, goal badge, chart range, future-date rule |

## Project structure
```
keepfit-ui-tests/
├── config/
│   ├── playwright.config.js   Playwright settings (browser, reports, timeouts)
│   └── env.js                 Base URL / API URL (reads url/url.json, env overrides)
├── url/
│   └── url.json               All page paths and API endpoints in one place
├── pages/                     Page Objects (*.js) – locators + actions per screen
│   ├── BasePage.js            Sidebar menu, logout, alerts, login-with-token
│   ├── LoginPage.js
│   ├── DashboardPage.js
│   ├── ProfilePage.js
│   ├── DietPlansPage.js
│   ├── DietPlanDetailPage.js
│   └── StepsPage.js
├── tests/                     Test specs (*.spec.js)
├── utils/
│   ├── fixtures.js            Custom fixtures: page objects, API client, logged-in user
│   ├── apiClient.js           REST API helper to create test data quickly
│   ├── testData.js            Unique users, profile / diet / meal data, dates
│   ├── calculations.js        Expected BMI, BMR, TDEE, calories (same formulas as the app)
│   └── globalSetup.js         Checks the app is running before the tests start
└── package.json
```

## Requirements
- Node.js 18+
- The Keep Fit app running locally (`bash start.sh` in the `keepfit` folder)
  - Web app: http://localhost:5173 · API: http://localhost:8000

## Quick commands
```bash
# --- 1. Install (first time only) ---
npm install                      # installs @playwright/test
npx playwright install chromium  # downloads the test browser

# --- 2. Start the Keep Fit app (in another terminal) ---
cd ~/Desktop/keepfit && bash start.sh

# --- 3. Run tests ---
npm test                 # all suites (headless)
npm run test:headed      # watch the browser while tests run
npm run test:ui          # Playwright UI mode (pick & debug tests)
npm run test:smoke       # one suite: smoke | login | dashboard | profile | diet | steps

# --- 4. Reports ---
npm run report           # opens the HTML report (reports/html-report)
npx playwright show-trace test-results/<test-folder>/trace.zip   # trace of a failed test
```

Different URLs? Override without editing files:
`BASE_URL=http://localhost:5173 API_URL=http://localhost:8000 npm test`

## Design notes
- **POM:** specs never use raw selectors; they call page-object methods (`loginPage.login()`, `stepsPage.logSteps()`).
- **Locators:** user-facing locators first (`getByRole`, `getByLabel`, `getByPlaceholder`), CSS classes only where the UI has no accessible name.
- **Test data:** every test creates its own unique user through the API (`utils/fixtures.js`), so tests are independent and can run in any order.
- **Expected values:** calories, BMI, BMR, TDEE and calorie targets are calculated in `utils/calculations.js` with the same formulas as the backend, then compared with the UI.
- **Workers = 1:** the app uses one SQLite database, so tests run one at a time for stable results.
- **On failure:** screenshot, video and trace are saved in `test-results/`.

## Known issue found by the tests
**Guest upgrade success message is never shown** (`03-profile.spec.js › guest can upgrade…`).
After a guest creates an account on the Profile page, the account is created correctly, but the
page switches straight to the member view, so the message *"Your account is ready! All your guest data has been kept."*
is never displayed. The test checks the real result instead (sidebar shows **Member**, guest banner disappears).
