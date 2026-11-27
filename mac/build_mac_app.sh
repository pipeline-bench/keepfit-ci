#!/usr/bin/env bash
# Builds "Keep Fit.app" (a double-clickable macOS app) and puts it in ~/Applications and on the Desktop.
# Run from the keepfit folder:   bash mac/build_mac_app.sh
# Add --no-open to build without opening the app at the end:  bash mac/build_mac_app.sh --no-open
set -e
OPEN_APP=1
for arg in "$@"; do
  if [ "$arg" = "--no-open" ]; then OPEN_APP=0; fi
done
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
APP_NAME="Keep Fit"

if [ "$(uname)" != "Darwin" ]; then echo "This script only runs on macOS."; exit 1; fi
if [ ! -x backend/.venv/bin/python ] || [ ! -d frontend/node_modules ]; then
  echo "==> First-time setup"
  bash setup.sh
fi

echo "==> Installing the desktop window library (pywebview)"
backend/.venv/bin/python -m pip install -q "pywebview>=5.0"

echo "==> Building the React UI"
(cd frontend && npm run build)

echo "==> Creating the app icon"
ICONSET="$(mktemp -d)/KeepFit.iconset"
mkdir -p "$ICONSET"
for s in 16 32 128 256 512; do
  sips -z $s $s mac/icon.png --out "$ICONSET/icon_${s}x${s}.png" >/dev/null
  d=$((s * 2))
  sips -z $d $d mac/icon.png --out "$ICONSET/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$ICONSET" -o mac/KeepFit.icns

echo "==> Assembling ${APP_NAME}.app"
BUILD="$ROOT/mac/build"
APP="$BUILD/${APP_NAME}.app"
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp mac/KeepFit.icns "$APP/Contents/Resources/KeepFit.icns"

cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>${APP_NAME}</string>
  <key>CFBundleDisplayName</key><string>${APP_NAME}</string>
  <key>CFBundleIdentifier</key><string>com.keepfit.desktop</string>
  <key>CFBundleVersion</key><string>1.0.0</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleExecutable</key><string>KeepFit</string>
  <key>CFBundleIconFile</key><string>KeepFit</string>
  <key>LSMinimumSystemVersion</key><string>11.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSAppTransportSecurity</key>
  <dict><key>NSAllowsLocalNetworking</key><true/></dict>
</dict>
</plist>
PLIST

cat > "$APP/Contents/MacOS/KeepFit" <<LAUNCHER
#!/bin/bash
# Launcher: runs the Keep Fit desktop app from the project folder.
PROJECT="$ROOT"
LOG="\$HOME/Library/Logs/KeepFit.log"
if [ ! -x "\$PROJECT/backend/.venv/bin/python" ]; then
  osascript -e 'display alert "Keep Fit" message "Project folder not found at:\n$ROOT\n\nRun mac/build_mac_app.sh again from the keepfit folder."'
  exit 1
fi
cd "\$PROJECT/backend"
exec "\$PROJECT/backend/.venv/bin/python" desktop.py >>"\$LOG" 2>&1
LAUNCHER
chmod +x "$APP/Contents/MacOS/KeepFit"

echo "==> Installing"
mkdir -p "$HOME/Applications"
rm -rf "$HOME/Applications/${APP_NAME}.app"
cp -R "$APP" "$HOME/Applications/"
rm -rf "$HOME/Desktop/${APP_NAME}.app"
cp -R "$APP" "$HOME/Desktop/"
touch "$HOME/Applications/${APP_NAME}.app" "$HOME/Desktop/${APP_NAME}.app"

echo ""
echo "✅ Done! '${APP_NAME}' is on your Desktop and in ~/Applications (also searchable in Spotlight / Launchpad)."
echo "   Tip: right-click its Dock icon > Options > Keep in Dock."
echo "   Note: keep the 'keepfit' folder where it is — the app runs from it."
echo "   Logs: ~/Library/Logs/KeepFit.log"
if [ "$OPEN_APP" = "1" ]; then
  open "$HOME/Applications/${APP_NAME}.app"
else
  echo "   Not opened (--no-open). Double-click '${APP_NAME}' on your Desktop to start it."
fi
