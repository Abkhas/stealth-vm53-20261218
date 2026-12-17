#!/usr/bin/env python3
"""Render the judge-sheet screenshots from the real game.

Shot 1 is the cover: one large scene, the room filling over 70% of
the frame height. Shots 2-4 (recovery, almanac, grade) are the
proofs the gate asks for; they sit under the cover as thumbnails,
never beside it as equal panels.
"""
import functools
import http.server
import pathlib
import subprocess
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parent.parent
FRAMES = [
    ("1-the-turning-stacks.jpg", "1"),
    ("2-behind-the-stacks-recovery.jpg", "2"),
    ("3-stack-almanac.jpg", "3"),
    ("4-unseen-grade-s.jpg", "4"),
]


def find_chromium():
    patterns = [
        ".cache/ms-playwright/chromium_headless_shell-*/chrome-linux/headless_shell",
        ".cache/ms-playwright/chromium-*/chrome-linux/chrome",
    ]
    for pattern in patterns:
        hits = sorted(pathlib.Path.home().glob(pattern))
        if hits:
            return str(hits[-1])
    sys.exit("no playwright chromium found")


def serve(root):
    handler = functools.partial(
        http.server.SimpleHTTPRequestHandler, directory=str(root))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server.server_address[1]


def normalise(path):
    """Trim page background and force the 1024x640 judge frame."""
    from PIL import Image, ImageChops
    image = Image.open(path).convert("RGB")
    background = Image.new("RGB", image.size, (13, 36, 32))
    bbox = ImageChops.difference(image, background).convert("L").point(
        lambda value: 255 if value > 12 else 0).getbbox()
    if bbox:
        image = image.crop(bbox)
    if image.size != (1024, 640):
        image = image.resize((1024, 640), Image.LANCZOS)
    image.save(path, quality=88)
    return path.stat().st_size


def main():
    port = serve(ROOT)
    browser = find_chromium()
    for name, shot in FRAMES:
        target = ROOT / "screenshots" / name
        subprocess.run(
            [browser, "--headless", "--disable-gpu", "--no-sandbox",
             "--window-size=1024,640", "--hide-scrollbars",
             f"--screenshot={target}",
             f"http://127.0.0.1:{port}/game/index.html?shot={shot}"],
            check=True, capture_output=True)
        print(name, normalise(target))


if __name__ == "__main__":
    main()
