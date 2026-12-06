"""Single-click launcher for AegisVault Cybersecurity Monitoring Dashboard."""

import os
import subprocess
import sys
import time
import urllib.request
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
LOG_DIR = ROOT / "logs"
LOG_DIR.mkdir(exist_ok=True)


def is_ready(url: str) -> bool:
    try:
        with urllib.request.urlopen(url, timeout=1.5) as resp:
            return resp.status == 200
    except Exception:
        return False


def main() -> int:
    no_browser = "--no-browser" in sys.argv
    flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)

    if not is_ready("http://127.0.0.1:8000/health"):
        env = os.environ.copy()
        env["PYTHONPATH"] = str(ROOT / "backend")
        uvicorn_exe = ROOT / "backend" / ".venv" / "Scripts" / "uvicorn.exe"
        backend_log = open(LOG_DIR / "backend.log", "a", encoding="utf-8")
        subprocess.Popen(
            [str(uvicorn_exe), "app.main:app", "--host", "127.0.0.1", "--port", "8000"],
            cwd=str(ROOT),
            env=env,
            stdout=backend_log,
            stderr=backend_log,
            creationflags=flags,
        )

    if not is_ready("http://127.0.0.1:5173/"):
        frontend_log = open(LOG_DIR / "frontend.log", "a", encoding="utf-8")
        subprocess.Popen(
            ["cmd.exe", "/c", "npm --prefix frontend run dev -- --host 127.0.0.1 --port 5173"],
            cwd=str(ROOT),
            stdout=frontend_log,
            stderr=frontend_log,
            creationflags=flags,
        )

    for _ in range(30):
        if is_ready("http://127.0.0.1:8000/health") and is_ready("http://127.0.0.1:5173/"):
            if not no_browser:
                webbrowser.open("http://127.0.0.1:5173")
            print("AegisVault is running at http://127.0.0.1:5173")
            return 0
        time.sleep(1)

    print("Timed out waiting for services. Check logs/backend.log and logs/frontend.log")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
