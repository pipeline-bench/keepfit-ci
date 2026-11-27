"""Keep Fit desktop app (macOS).

Runs the FastAPI API + the built React UI on 127.0.0.1:8765 and shows it
in a native window (WKWebView via pywebview). Closing the window quits the app.
"""
import os
import socket
import sys
import threading
import time
from pathlib import Path

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent
DIST = ROOT / "frontend" / "dist"
ICON = ROOT / "mac" / "icon.png"
DATA = Path.home() / "Library" / "Application Support" / "KeepFit"
HOST, PORT = "127.0.0.1", 8765

os.chdir(BASE)
sys.path.insert(0, str(BASE))
DATA.mkdir(parents=True, exist_ok=True)


def port_in_use() -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.3)
        return s.connect_ex((HOST, PORT)) == 0


def build_app():
    import django
    from django.core.management import call_command

    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "keepfit.settings")
    django.setup()
    call_command("migrate", interactive=False, verbosity=0)  # keeps the database up to date

    from fastapi.responses import FileResponse
    from starlette.exceptions import HTTPException as StarletteHTTPException
    from starlette.staticfiles import StaticFiles

    from api.main import app

    class SPAStaticFiles(StaticFiles):
        """Serve index.html for client-side routes like /dashboard."""

        async def get_response(self, path, scope):
            try:
                return await super().get_response(path, scope)
            except StarletteHTTPException as exc:
                if exc.status_code == 404 and not path.startswith("api"):
                    return FileResponse(DIST / "index.html")
                raise

    if not (DIST / "index.html").exists():
        raise SystemExit("The UI is not built yet. Run: bash mac/build_mac_app.sh")
    app.mount("/", SPAStaticFiles(directory=DIST, html=True), name="ui")
    return app


def run_server(app):
    import uvicorn

    uvicorn.run(app, host=HOST, port=PORT, log_level="warning")


def wait_for_server(timeout=20):
    end = time.time() + timeout
    while time.time() < end:
        if port_in_use():
            return True
        time.sleep(0.15)
    return False


def brand_app():
    """Show 'Keep Fit' (not 'Python') in the menu bar and our icon in the Dock."""
    try:
        from AppKit import NSApplication, NSImage
        from Foundation import NSBundle

        info = NSBundle.mainBundle().infoDictionary()
        info["CFBundleName"] = "Keep Fit"
        info["CFBundleDisplayName"] = "Keep Fit"
        if ICON.exists():
            NSApplication.sharedApplication().setApplicationIconImage_(
                NSImage.alloc().initWithContentsOfFile_(str(ICON))
            )
    except Exception:
        pass


def main():
    import webview

    if port_in_use():
        # Another Keep Fit (or `start.sh`) is already serving on this port — just open a window.
        server_started = False
    else:
        app = build_app()
        threading.Thread(target=run_server, args=(app,), daemon=True).start()
        server_started = wait_for_server()
        if not server_started:
            raise SystemExit("Keep Fit server did not start.")

    webview.create_window(
        "Keep Fit",
        f"http://{HOST}:{PORT}/",
        width=1280,
        height=820,
        min_size=(900, 640),
        background_color="#f4f7f5",
    )
    brand_app()
    webview.start(
        private_mode=False,  # keep the login between launches
        storage_path=str(DATA / "webview"),
    )


if __name__ == "__main__":
    main()
