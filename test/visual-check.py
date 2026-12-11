import subprocess
import time
import urllib.request
import os
import sys

# Ensure clean UTF-8 console output
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

PORT = int(os.environ.get("PORT", "4173"))
BASE_URL = f"http://127.0.0.1:{PORT}"
CHROME_PATH = os.environ.get("CHROME_PATH", r"C:\Program Files\Google\Chrome\Application\chrome.exe")
OUTPUT_DIR = os.environ.get(
    "ROCKETMIND_SCREENSHOT_DIR",
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "screenshots")
)

os.makedirs(OUTPUT_DIR, exist_ok=True)

print(f"Starting static web server on port {PORT}...")
server = subprocess.Popen(
    [sys.executable, "-m", "http.server", str(PORT)],
    stdout=subprocess.DEVNULL,
    stderr=subprocess.DEVNULL
)

try:
    ready = False
    for _ in range(30):
        try:
            with urllib.request.urlopen(BASE_URL, timeout=1) as resp:
                if resp.status == 200:
                    ready = True
                    break
        except Exception:
            time.sleep(0.2)

    if not ready:
        raise RuntimeError("Static HTTP server failed to become responsive.")

    print("Server ready. Capturing dark-theme screenshots...")

    routes = [
        ("overview", f"{BASE_URL}/#overview", "1440,1100"),
        ("replay", f"{BASE_URL}/#replay", "1440,1100"),
        ("experiments", f"{BASE_URL}/#experiments", "1440,1100"),
        ("analysis", f"{BASE_URL}/#analysis", "1440,1100"),
        ("behavior", f"{BASE_URL}/#behavior", "1440,1100"),
        ("methodology", f"{BASE_URL}/#methodology", "1440,1100"),
        ("mobile-overview", f"{BASE_URL}/#overview", "390,844")
    ]

    for name, url, window_size in routes:
        out_path = os.path.join(OUTPUT_DIR, f"{name}.png")
        print(f"  Capturing {name} ({window_size}) -> {out_path}")
        cmd = [
            CHROME_PATH,
            "--headless=new",
            "--disable-gpu",
            "--no-sandbox",
            f"--window-size={window_size}",
            f"--screenshot={out_path}",
            "--run-all-compositor-stages-before-draw",
            url
        ]
        try:
            res = subprocess.run(cmd, capture_output=True, text=True, timeout=25)
            if res.returncode != 0:
                print(f"    Warning: Chrome exited with {res.returncode}: {res.stderr}")
            else:
                if os.path.exists(out_path):
                    size = os.path.getsize(out_path)
                    print(f"    [OK] Screenshot created: {size:,} bytes")
                else:
                    print(f"    [FAIL] Screenshot file not found")
        except subprocess.TimeoutExpired:
            print(f"    [WARN] Timed out capturing {name}")

    print("\nAll route screenshot captures completed!")

finally:
    print("Terminating server process...")
    server.terminate()
    server.wait()
