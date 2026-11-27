# Keep Fit 💚

A health web app: track daily steps, see calories burned, and create daily diet programs (breakfast, lunch, dinner) based on height, weight and goal.

| Layer | Technology | Port |
|---|---|---|
| UI | React 18 + Vite | 5173 |
| REST API | FastAPI | 8000 (docs: `/docs`) |
| Backend / data | Django 5 (models, migrations, admin) + SQLite | 8001 (admin: `/admin`) |

## Requirements
- Python 3.10+
- Node.js 18+
- VS Code (recommended extensions are suggested automatically)

## Run in VS Code
1. **File → Open Folder…** and choose the `keepfit` folder.
2. Open a terminal in VS Code (**Terminal → New Terminal**) and run the setup once:
   - macOS / Linux: `bash setup.sh`
   - Windows: `setup.bat`

   This installs the VS Code tasks/debug configs (from `vscode-config/` into `.vscode/`),
   the Python & npm packages, and creates the database.
3. **Terminal → Run Task… → `2. Start Keep Fit`** — or press **Cmd/Ctrl + Shift + B**.
   Three terminals start: API, Django admin and React.
4. Open **http://localhost:5173**

Optional: **Run Task… → `Create Django admin user`**, then sign in at http://localhost:8001/admin.

Debugging: the **Run and Debug** panel has configs for the API, Django admin and Chrome.

### Manual commands
```bash
# backend
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python manage.py makemigrations core && python manage.py migrate
uvicorn api.main:app --reload --port 8000      # API
python manage.py runserver 8001                # admin (optional)

# frontend (new terminal)
cd frontend && npm install && npm run dev
```

## Use as a Mac app 🍏
Run once from the `keepfit` folder:
```bash
bash mac/build_mac_app.sh
```
This builds **Keep Fit.app** (own window, Dock icon, no browser/terminal needed), puts it on your
Desktop and in `~/Applications`, and opens it. Find it later with Spotlight (Cmd+Space → "Keep Fit").
Keep the `keepfit` folder where it is — the app runs from it. After changing the code, run the script again.
Logs: `~/Library/Logs/KeepFit.log`

## Features
- **Login, sign up, or continue as guest.** Guests can later create an account and keep all their data.
- **Steps:** log steps per day (re-logging a day updates it), live calorie/distance preview, 7/14/30-day chart, daily goal and streak.
- **Calories from steps:** stride = 41.5% of height; calories ≈ distance (km) × weight (kg) × 0.57.
- **Diet programs:** for yourself or someone else. Enter height, weight, age, sex, activity and goal →
  BMI, BMR (Mifflin-St Jeor), TDEE and a daily calorie target (−500 lose / +400 gain).
  Each day has **breakfast (30%) / lunch (40%) / dinner (30%)**. Choose suggested meals (optionally vegetarian) or write every meal yourself. Edit, add, delete, mark meals as eaten, add days and print.
- **Profile:** body details, BMI scale, step goal.

## Project structure
```
keepfit/
├── backend/
│   ├── keepfit/          Django settings & admin URLs
│   ├── core/             Django models + admin (Profile, StepEntry, DietPlan, Meal)
│   └── api/              FastAPI app (routers, schemas, JWT auth, calculations, diet generator)
├── frontend/src/         React pages & components
└── .vscode/              tasks, launch configs, settings
```

Guest cleanup (optional): `python manage.py cleanup_guests --days 7`

> Calorie values are estimates and not medical advice.

## Quick commands
Run these in the VS Code terminal from the `keepfit` folder.

```bash
# --- 1. Setup (first time only) ---
# Creates the Python virtual environment, installs Python & npm packages,
# creates the database and installs the VS Code tasks/debug configs.
bash setup.sh

# --- 2. Start ---
# Starts the API (port 8000), Django admin (port 8001) and React (port 5173).
# Open http://localhost:5173 — press Ctrl+C to stop everything.
bash start.sh

# --- 3. Create a Django superuser (admin panel login) ---
# Run in a NEW terminal while start.sh is running. You will be asked for a
# username and password (the password is not shown while typing).
cd backend && ./.venv/bin/python manage.py createsuperuser && cd ..

# One-line alternative without prompts (username: admin, password: Admin12345):
cd backend && DJANGO_SUPERUSER_PASSWORD=Admin12345 ./.venv/bin/python manage.py createsuperuser --username admin --email admin@example.com --noinput && cd ..
# Then sign in at http://localhost:8001/admin

# Forgot the admin password? Reset it:
cd backend && ./.venv/bin/python manage.py changepassword admin && cd ..
```
