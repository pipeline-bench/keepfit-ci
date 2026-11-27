#!/usr/bin/env bash
# Keep Fit — first-time setup (macOS / Linux)
set -e
cd "$(dirname "$0")"

echo "==> Checking requirements"
PY=""
for c in python3.13 python3.12 python3.11 python3.10 python3; do
  if command -v "$c" >/dev/null 2>&1 && "$c" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)' 2>/dev/null; then
    PY="$c"; break
  fi
done
if [ -z "$PY" ]; then
  echo "❌ Python 3.10 or newer is required. Install it from https://www.python.org/downloads/ (or: brew install python)"
  exit 1
fi
echo "    Using $($PY --version)"
command -v npm >/dev/null || { echo "❌ Node.js is required: https://nodejs.org/ (or: brew install node)"; exit 1; }
echo "    Using Node $(node --version)"

echo "==> VS Code: installing tasks & debug configs"
mkdir -p .vscode
cp vscode-config/*.json .vscode/

echo "==> Backend: creating virtual environment"
cd backend
[ -d .venv ] || "$PY" -m venv .venv
./.venv/bin/python -m pip install --upgrade pip -q
./.venv/bin/python -m pip install -r requirements.txt

echo "==> Backend: creating the database"
./.venv/bin/python manage.py makemigrations core
./.venv/bin/python manage.py migrate

echo "==> Frontend: installing packages"
cd ../frontend
npm install

echo ""
echo "✅ Setup complete!"
echo "In VS Code: Terminal > Run Task... > '2. Start Keep Fit'  (or press Cmd/Ctrl+Shift+B)"
echo "Then open http://localhost:5173"
