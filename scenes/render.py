"""Turns the scenes into the pictures on the profile.

    python scenes/render.py                    every picture
    python scenes/render.py banner             one of them
    python scenes/render.py banner --look      quick stills of one scene, into preview/
    python scenes/render.py banner --still     only the version without motion
    python scenes/render.py banner --play      play it live, open the address it prints

Needs: npm install (in scenes/), pip install playwright pillow numpy, and Chromium.
"""

import argparse
import base64
import functools
import http.server
import io
import json
import shutil
import tempfile
import threading
import time
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ASSETS = HERE.parent / "assets"
PREVIEW = HERE.parent / "preview"

# fps: pictures per second. quality: 0 to 100. limit: the size in MB that the file should stay under.
# A name ending in -phone is the same scene built for narrow screens. Pictures without fps stand still.
SCENES = {
    "banner": dict(fps=30, quality=80, limit=10),
    "banner-phone": dict(fps=20, quality=70, limit=4),
    "worldsim": dict(fps=20, quality=78, limit=1.6),
    "neuralquest": dict(fps=20, quality=78, limit=1.6),
    "speech": dict(fps=20, quality=78, limit=1.6),
    "transactions": dict(fps=20, quality=78, limit=1.6),
    "agrifeed": dict(fps=20, quality=78, limit=1.6),
    "palette": dict(fps=20, quality=78, limit=1.6),
    "toolbox": dict(fps=20, quality=78, limit=1.6),
    "footer": dict(fps=20, quality=78, limit=1.6),
    "signs-email": {},
    "signs-linkedin": {},
    "signs-portfolio": {},
    "board": {},
}


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def serve(port=0):
    server = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Quiet, directory=str(HERE)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server.server_address[1]


def open_scene(browser, port, name):
    page = browser.new_page()
    page.on("console", lambda m: print("  browser:", m.text) if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: print("  browser:", e))
    scene, _, variant = name.partition("-")
    extra = "&narrow" if variant == "phone" else f"&pick={variant}" if variant else ""
    page.goto(f"http://127.0.0.1:{port}/play.html?capture&scene={scene}{extra}")
    page.wait_for_function("window.ready", timeout=60000)
    return page, page.evaluate("window.info")


def grab(page, t, samples):
    data = page.evaluate("([t, n]) => { window.frame(t, n); return document.querySelector('canvas').toDataURL('image/png') }", [t, samples])
    return Image.open(io.BytesIO(base64.b64decode(data.split(",")[1]))).convert("RGB")


class Settle:
    """Keeps a pixel exactly as it was until it visibly changes, so still parts of the picture cost nothing."""

    def __init__(self, tolerance=5):
        self.tolerance, self.held = tolerance, None

    def __call__(self, frame):
        """The settled picture, or None if nothing visible has changed."""
        new = np.asarray(frame).astype(np.int16)
        if self.held is None:
            self.held = new
            return frame
        moved = np.abs(new - self.held).max(axis=2) > self.tolerance
        if not moved.any():
            return None
        grown = moved.copy()  # take the pixels around a change too, or it would leave a trail of crumbs
        for shift in (-2, -1, 1, 2):
            grown |= np.roll(moved, shift, 0) | np.roll(moved, shift, 1)
        self.held = np.where(grown[..., None], new, self.held)
        return Image.fromarray(self.held.astype(np.uint8))


class Film(Image.Image):
    """A list of picture files that Pillow reads one by one, so a long film does not have to fit in memory."""

    def __init__(self, paths):
        super().__init__()
        self.paths, self.n_frames = paths, len(paths)
        self.seek(0)

    def seek(self, i):
        frame = Image.open(self.paths[i]).convert("RGB")
        self.im, self._mode, self._size = frame.im, frame.mode, frame.size

    def load(self):
        return self.im.pixel_access(False)


def film(page, info, name, samples):
    opts, started = SCENES[name], time.time()
    count = round(info["duration"] * opts["fps"])
    settle, paths, stamps, first, last, largest = Settle(), [], [], None, None, 0
    with tempfile.TemporaryDirectory() as folder:
        for i in range(count):
            frame = grab(page, i / opts["fps"], samples)
            now = np.asarray(frame).astype(np.int16)
            if first is None:
                first = now
            else:
                largest = max(largest, float(np.abs(now - last).mean()))
            last = now
            kept = settle(frame)
            if kept is not None:
                paths.append(Path(folder) / f"{i:05d}.png")
                kept.save(paths[-1], compress_level=1)
                stamps.append(round(i * 1000 / opts["fps"]))
        stamps.append(round(info["duration"] * 1000))
        durations = [b - a for a, b in zip(stamps, stamps[1:])]
        ASSETS.mkdir(exist_ok=True)
        target = ASSETS / f"{name}.webp"
        quality = opts["quality"]
        while True:
            Film(paths).save(target, "WEBP", save_all=True, duration=durations, loop=0, quality=quality, method=4, minimize_size=True)
            size = target.stat().st_size / 1e6
            if size <= opts["limit"] or quality <= 60:
                break
            print(f"  {name}: {size:.2f} MB at quality {quality}, trying lower")
            quality -= 5
    seam = float(np.abs(first - last).mean())
    note = "" if size <= opts["limit"] else f"  OVER the limit of {opts['limit']} MB"
    print(f"{name}: {len(paths)} of {count} frames kept, quality {quality}, {size:.2f} MB, {time.time() - started:.0f}s, step at the seam {seam:.2f} (largest inside {largest:.2f}){note}", flush=True)


def still(page, info, name):
    """The picture for visitors who have motion turned off."""
    ASSETS.mkdir(exist_ok=True)
    picture = grab(page, info["still"], 96)
    if name == "board":  # the daily job writes on this one, so it gets no compression, and a note of where the panels are
        picture.save(ASSETS / "board-empty.png", optimize=True)
        (ASSETS / "board-empty.json").write_text(json.dumps(info["spots"]))
    else:
        picture.save(ASSETS / (f"{name}-still.webp" if info["duration"] else f"{name}.webp"), quality=90, method=6)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("scenes", nargs="*", default=list(SCENES))
    parser.add_argument("--look", action="store_true", help="only draw a few stills into preview/")
    parser.add_argument("--at", help="with --look: the seconds to draw, for example 0,2.5,9")
    parser.add_argument("--still", action="store_true", help="only draw the version without motion")
    parser.add_argument("--play", action="store_true", help="play the scene in your browser")
    parser.add_argument("--samples", type=int, default=0, help="renders per picture; more is smoother and slower")
    args = parser.parse_args()
    if args.play:
        print(f"http://localhost:{serve(8123)}/play.html?scene={args.scenes[0]}  (Ctrl+C stops)")
        while True:
            time.sleep(60)
    port = serve()
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which("chromium"), args=["--headless=new", "--use-angle=gl-egl", "--ignore-gpu-blocklist"])
        for name in args.scenes:
            page, info = open_scene(browser, port, name)
            if args.look:
                PREVIEW.mkdir(exist_ok=True)
                times = [float(s) for s in args.at.split(",")] if args.at else [info["duration"] * k / 6 for k in range(6 if info["duration"] else 1)]
                for t in times:
                    grab(page, t, args.samples or 32).save(PREVIEW / f"{name}-{t:05.2f}.png")
                print(f"{name}: {len(times)} stills in preview/")
            else:
                if info["duration"] and not args.still:
                    film(page, info, name, args.samples or 48)
                still(page, info, name)
            page.close()
        browser.close()


if __name__ == "__main__":
    main()
