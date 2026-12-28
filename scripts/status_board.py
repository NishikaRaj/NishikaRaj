"""Writes today's numbers onto the status board. Runs once a day in .github/workflows/status.yml.

The empty board (assets/board-empty.png) is a finished picture from scenes/board.js, and board-empty.json says where its
three dark panels are. This script only adds the text, so it needs nothing but Pillow.

    GITHUB_TOKEN=... python scripts/status_board.py out/board.webp
"""

import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
USER = "NishikaRaj"
DEMO = "https://barely-functional-pi.vercel.app"
INDIA = timezone(timedelta(hours=5, minutes=30))
MINT, CORAL, AMBER, GREY = "#7ff5d6", "#ff8a66", "#ffd58a", "#9fc3c4"


def demo_online():
    """True if the AgriFeed demo answers. Tries three times, so one hiccup does not count as down."""
    for _ in range(3):
        try:
            request = urllib.request.Request(DEMO, headers={"User-Agent": "status-board"})
            with urllib.request.urlopen(request, timeout=20) as reply:
                if reply.status == 200:
                    return True
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            pass
    return False


def github(token):
    """Commits so far this year, and the project she pushed to last."""
    now = datetime.now(INDIA)
    query = """query($user: String!, $from: DateTime!) { user(login: $user) {
      contributionsCollection(from: $from) { totalCommitContributions }
      repositories(first: 10, ownerAffiliations: OWNER, privacy: PUBLIC, orderBy: {field: PUSHED_AT, direction: DESC}) { nodes { name pushedAt } }
    } }"""
    body = json.dumps({"query": query, "variables": {"user": USER, "from": f"{now.year}-01-01T00:00:00+05:30"}}).encode()
    request = urllib.request.Request("https://api.github.com/graphql", body, {"Authorization": f"Bearer {token}", "User-Agent": "status-board"})
    with urllib.request.urlopen(request, timeout=30) as reply:
        answer = json.load(reply)
    if answer.get("errors"):
        sys.exit(f"GitHub said: {answer['errors']}")
    user = answer["data"]["user"]
    latest = next((r for r in user["repositories"]["nodes"] if r["name"] != USER), None)  # not this profile itself
    return user["contributionsCollection"]["totalCommitContributions"], latest


def ago(stamp):
    then = datetime.fromisoformat(stamp.replace("Z", "+00:00")).astimezone(INDIA).date()
    days = (datetime.now(INDIA).date() - then).days
    return "today" if days <= 0 else "yesterday" if days == 1 else f"{days} days ago"


def font(size, weight=800):
    return ImageFont.truetype(str(ROOT / "scenes" / "fonts" / f"Unbounded-{weight}.ttf"), size)


def fit(text, width, size, weight=800):
    """The largest font up to `size` in which the text fits."""
    while size > 14 and font(size, weight).getlength(text) > width:
        size -= 1
    return font(size, weight)


def words(name):
    """speech-emotion-recognition -> two lines that fit a panel."""
    parts = name.replace("_", "-").split("-")
    if len(parts) == 1 or len(name) <= 12:
        return [" ".join(parts)]
    cut = min(range(1, len(parts)), key=lambda i: abs(len(" ".join(parts[:i])) - len(" ".join(parts[i:]))))
    return [" ".join(parts[:cut]), " ".join(parts[cut:])]


def draw(online, commits, latest, target):
    board = Image.open(ROOT / "assets" / "board-empty.png").convert("RGB")
    ink = Image.new("RGBA", board.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ink)
    name = words(latest["name"]) if latest else ["-"]
    panels = [
        ("AgriFeed demo", ["ONLINE" if online else "OFFLINE"], "checked today", MINT if online else CORAL),
        ("Last worked on", name, ago(latest["pushedAt"]) if latest else "", AMBER),
        (f"Commits in {datetime.now(INDIA).year}", [f"{commits:,}"], "and counting", MINT),
    ]
    for (x0, y0, x1, y1), (label, lines, note, color) in zip(json.loads((ROOT / "assets" / "board-empty.json").read_text()), panels):
        pad, width, height = 30, x1 - x0 - 60, y1 - y0
        d.text((x0 + pad, y0 + height * 0.17), label, font=fit(label, width, 28, 500), fill=GREY, anchor="lm")
        big = min((fit(line, width, 40 if len(lines) > 1 else 78) for line in lines), key=lambda f: f.size)
        for i, line in enumerate(lines):
            y = y0 + height * 0.5 + (i - (len(lines) - 1) / 2) * big.size * 1.25
            d.text((x0 + pad, y), line, font=big, fill=color, anchor="lm")
        d.text((x0 + pad, y0 + height * 0.83), note, font=fit(note or "-", width, 26, 500), fill=GREY, anchor="lm")
    # the letters light up the panel around them a little, like every other lamp on the page
    halo = ink.filter(ImageFilter.GaussianBlur(9))
    halo.putalpha(halo.getchannel("A").point(lambda a: int(a * 0.55)))
    board.paste(halo, (0, 0), halo)
    board.paste(ink, (0, 0), ink)
    target.parent.mkdir(parents=True, exist_ok=True)
    board.save(target, "WEBP", quality=90, method=6)


def main():
    token = os.environ.get("GITHUB_TOKEN")
    if not token:
        sys.exit("GITHUB_TOKEN is not set")
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "out" / "board.webp"
    online, (commits, latest) = demo_online(), github(token)
    draw(online, commits, latest, target)
    print(f"demo {'online' if online else 'offline'}, {commits} commits, last: {latest}")


if __name__ == "__main__":
    main()
