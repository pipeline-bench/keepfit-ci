#!/usr/bin/env bash
# Keep Fit — start API (8000), Django admin (8001) and React (5173). Ctrl+C stops all.
cd "$(dirname "$0")"

if [ ! -x backend/.venv/bin/python ] || [ ! -d frontend/node_modules ]; then
  echo "Run 'bash setup.sh' first."; exit 1
fi

trap 'echo; echo "Stopping Keep Fit..."; kill 0' INT TERM EXIT

(cd backend && ./.venv/bin/python -m uvicorn api.main:app --reload --port 8000) &
(cd backend && ./.venv/bin/python manage.py runserver 8001) &
(cd frontend && npm run dev) &

sleep 3
echo ""
echo "✅ Keep Fit is running"
echo "   App:        http://localhost:5173"
echo "   API docs:   http://localhost:8000/docs"
echo "   Admin:      http://localhost:8001/admin"
echo "   Press Ctrl+C to stop."
wait
