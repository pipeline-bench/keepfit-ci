@echo off
REM Keep Fit - first-time setup (Windows)
cd /d %~dp0

echo ==^> VS Code: installing tasks ^& debug configs
if not exist .vscode mkdir .vscode
copy /Y vscode-config\*.json .vscode\ >nul

echo ==^> Backend: creating virtual environment
cd backend
if not exist .venv python -m venv .venv
.venv\Scripts\python -m pip install --upgrade pip -q
.venv\Scripts\python -m pip install -r requirements.txt || goto :error

echo ==^> Backend: creating the database
.venv\Scripts\python manage.py makemigrations core || goto :error
.venv\Scripts\python manage.py migrate || goto :error

echo ==^> Frontend: installing packages
cd ..\frontend
call npm install || goto :error

echo.
echo Setup complete! In VS Code: Terminal ^> Run Task... ^> "2. Start Keep Fit" (Ctrl+Shift+B)
echo Then open http://localhost:5173
exit /b 0

:error
echo Setup failed. See the messages above.
exit /b 1
