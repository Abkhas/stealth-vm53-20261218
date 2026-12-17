#!/usr/bin/env python3
"""Render the judge-sheet screenshots from the real game.

Shot 1 is the sheet cover: one large scene (the room fills over
70% of the frame height). Shots 2-4 are the recovery, almanac and
grade proofs the gate asks for; they sit under the cover, never
beside it as equal panels.
"""
import functools
import http.server
import pathlib
import subprocess
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = [
    ("1-the-turning-stacks.jpg", "1"),
    ("2-behind-the-stacks-recovery.jpg", "2"),
    ("3-stack-almanac.jpg", "3"),
    ("4-unseen-grade-s.jpg", "4"),
]


def chromium():
    hits = sorted(pathlib.Path.home().glob(
        ".cache/ms-playwright/chromium_headless_shell-*/chrome-linux/headless_shell"))
    hits += sorted(pathlib.Path.home().glob(
        ".cache/ms-playwright/chromium-*/chrome-linux/chrome"))
    if not hits:
        sys.exit("no playwright chromium found")
    return str(hits[-1])


handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
port = server.server_address[1]
for name, shot in SHOTS:
    url = f"http://127.0.0.1:{port}/game/index.html?shot={shot}"
    subprocess.run(
        [chromium(), "--headless", "--disable-gpu", "--no-sandbox",
         "--window-size=1024,640", "--hide-scrollbars",
         f"--screenshot={ROOT / 'screenshots' / name}", url],
        check=True, capture_output=True)
    from PIL import Image, ImageChops
    path = ROOT / "screenshots" / name
    image = Image.open(path).convert("RGB")
    background = Image.new("RGB", image.size, (13, 36, 32))
    bbox = ImageChops.difference(image, background).convert("L").point(
        lambda value: 255 if value > 12 else 0).getbbox()
    if bbox:
        image = image.crop(bbox)
    if image.size != (1024, 640):
        image = image.resize((1024, 640), Image.LANCZOS)
    image.save(path, quality=88)
    print(name, path.stat().st_size)
