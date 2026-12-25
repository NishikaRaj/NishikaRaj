#!/usr/bin/env python3
"""
Generates the animated SVGs for the GitHub profile README ("aurora / glass" theme).
GitHub READMEs can't run JavaScript but they do play SVG (SMIL) animations, so everything here is pure SVG.

Run:  python3 tools/generate_assets.py     -> writes ../assets/*.svg and ../preview.html
Edit PROJECTS / SKILL_RINGS below to change text.
"""
import math
import os
import random

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "assets"))
os.makedirs(OUT, exist_ok=True)

INK = "#07070f"
VI = "#8b6cff"
CY = "#22d3ee"
RO = "#ff5e9c"
MI = "#5bf0b5"
AM = "#ffc857"
BL = "#4da3ff"
OR = "#ff8a4c"
TXT = "#e9ecff"
MUT = "#8b90b8"
LINE = "#23244a"
SANS = "font-family=\"Inter,'SF Pro Display','Segoe UI',system-ui,-apple-system,Roboto,Helvetica,Arial,sans-serif\""
MONO = "font-family=\"ui-monospace,'SF Mono',Menlo,Consolas,'Courier New',monospace\""
SERIF = "font-family=\"Georgia,'Times New Roman',serif\""

# ----------------------------------------------------------------- CONFIG
SKILL_RINGS = [  # (ring name, colour, skills inner->outer)
    ("ML CORE", VI, ["PyTorch", "TensorFlow", "scikit-learn"]),
    ("DATA &amp; LANGUAGE", CY, ["Python", "NumPy / Pandas", "SQL"]),
    ("BUILD &amp; SHIP", RO, ["JavaScript", "FastAPI / Flask", "Git / GitHub", "LLMs / RAG"]),
]
EMAIL = "YOUR_EMAIL"
REPO = "https://github.com/NishikaRaj/"
# -------------------------------------------------------------------------


def svg(w, h, body, defs="", font=SANS):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" {font}><defs>{defs}</defs>{body}</svg>'


def lerp(c1, c2, t):
    a = [int(c1[i:i + 2], 16) for i in (1, 3, 5)]
    b = [int(c2[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(a, b))


def aurora(u, W, H, op=0.5):
    defs = f'<filter id="{u}bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="55"/></filter>'

    def blob(cx, cy, rx, ry, col, dx, dy, dur, o):
        return (f'<ellipse cx="{cx:.0f}" cy="{cy:.0f}" rx="{rx:.0f}" ry="{ry:.0f}" fill="{col}" opacity="{o}">'
                f'<animateTransform attributeName="transform" type="translate" values="0,0;{dx},{dy};0,0" dur="{dur}s" repeatCount="indefinite"/></ellipse>')
    body = (f'<g filter="url(#{u}bl)" opacity="{op}">' + blob(W * .18, H * .3, W * .26, H * .4, VI, 70, 30, 16, .9)
            + blob(W * .82, H * .35, W * .24, H * .38, CY, -60, 40, 20, .7)
            + blob(W * .5, H * 1.05, W * .3, H * .35, RO, 40, -30, 24, .6) + "</g>")
    return defs, body


def stars(W, H, n, seed):
    rnd = random.Random(seed)
    return "".join(
        f'<circle cx="{rnd.uniform(0, W):.0f}" cy="{rnd.uniform(0, H):.0f}" r="{rnd.uniform(.6, 1.6):.1f}" fill="#fff" opacity=".3">'
        f'<animate attributeName="opacity" values="0.1;0.8;0.1" dur="{rnd.uniform(2, 6):.1f}s" begin="-{rnd.uniform(0, 6):.1f}s" repeatCount="indefinite"/></circle>'
        for _ in range(n))


def fade_ticker(items, x, y, dur, attrs, frac=1.0, f=0.035):
    n, out = len(items), []
    for i, t in enumerate(items):
        s = i / n * frac
        e = (i + 1) / n * frac if i < n - 1 else 1.0
        pts = [(0, 0)]
        if s > 0:
            pts.append((s, 0))
        pts += [(s + f, 1), (max(e - f, s + f + 0.001), 1), (e, 0)]
        if e < 1:
            pts.append((1, 0))
        kt = ";".join(f"{p[0]:.4f}" for p in pts)
        vals = ";".join(str(p[1]) for p in pts)
        out.append(f'<text x="{x}" y="{y}" {attrs} opacity="0">{t}<animate attributeName="opacity" values="{vals}" keyTimes="{kt}" dur="{dur}s" repeatCount="indefinite"/></text>')
    return "".join(out)


def smooth(pts):
    d = f"M{pts[0][0]:.1f} {pts[0][1]:.1f}"
    n = len(pts)
    for i in range(n - 1):
        p0 = pts[i - 1] if i > 0 else pts[i]
        p1, p2 = pts[i], pts[i + 1]
        p3 = pts[i + 2] if i + 2 < n else pts[i + 1]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f" C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}"
    return d


def rpath(pts, closed=False, r=12):
    def toward(p, q, d):
        dx, dy = q[0] - p[0], q[1] - p[1]
        L = math.hypot(dx, dy) or 1
        d = min(d, L / 2)
        return (p[0] + dx / L * d, p[1] + dy / L * d)
    if closed:
        if pts[0] == pts[-1]:
            pts = pts[:-1]
        n = len(pts)
        ent = [toward(pts[i], pts[i - 1], r) for i in range(n)]
        ext = [toward(pts[i], pts[(i + 1) % n], r) for i in range(n)]
        d = f"M{ext[0][0]:.1f} {ext[0][1]:.1f}"
        for i in range(1, n + 1):
            j = i % n
            d += f" L{ent[j][0]:.1f} {ent[j][1]:.1f} Q{pts[j][0]:.1f} {pts[j][1]:.1f} {ext[j][0]:.1f} {ext[j][1]:.1f}"
        return d
    d = f"M{pts[0][0]:.1f} {pts[0][1]:.1f}"
    for i in range(1, len(pts) - 1):
        a = toward(pts[i], pts[i - 1], r)
        b = toward(pts[i], pts[i + 1], r)
        d += f" L{a[0]:.1f} {a[1]:.1f} Q{pts[i][0]:.1f} {pts[i][1]:.1f} {b[0]:.1f} {b[1]:.1f}"
    return d + f" L{pts[-1][0]:.1f} {pts[-1][1]:.1f}"


# ------------------------------------------------------------------ banner
def banner():
    W, H, u = 1000, 380, "bn"
    rnd = random.Random(8)
    ad, ab = aurora(u, W, H, .6)
    defs = (ad + f'<linearGradient id="{u}name" gradientUnits="userSpaceOnUse" x1="250" y1="0" x2="650" y2="0" spreadMethod="reflect">'
            f'<stop offset="0" stop-color="{VI}"/><stop offset=".5" stop-color="{CY}"/><stop offset="1" stop-color="{RO}"/>'
            f'<animate attributeName="x1" values="250;1050" dur="12s" repeatCount="indefinite"/><animate attributeName="x2" values="650;1450" dur="12s" repeatCount="indefinite"/></linearGradient>'
            f'<linearGradient id="{u}h" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1000" y2="0"><stop offset="0" stop-color="{VI}"/><stop offset=".5" stop-color="{CY}"/><stop offset="1" stop-color="{RO}"/></linearGradient>'
            f'<linearGradient id="{u}ln" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="{VI}" stop-opacity="0"/><stop offset=".5" stop-color="{CY}"/><stop offset="1" stop-color="{RO}" stop-opacity="0"/></linearGradient>'
            f'<filter id="{u}ng" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="16"/></filter>')
    p = [f'<rect width="{W}" height="{H}" fill="{INK}"/>', ab, stars(W, H, 40, 2)]
    # neural constellation wings (nodes drift, connecting lines follow)
    nodes = []
    for lo, hi in ((20, 300), (700, 980)):
        for _ in range(15):
            x, y = rnd.uniform(lo, hi), rnd.uniform(24, 292)
            frames = [(x, y), (x + rnd.uniform(-16, 16), y + rnd.uniform(-16, 16)), (x + rnd.uniform(-16, 16), y + rnd.uniform(-16, 16))]
            frames.append(frames[0])
            nodes.append(frames)
    seq = lambda fr, k: ";".join(f"{f[k]:.1f}" for f in fr)
    for i in range(len(nodes)):
        for j in range(i + 1, len(nodes)):
            (x1, y1), (x2, y2) = nodes[i][0], nodes[j][0]
            if math.hypot(x1 - x2, y1 - y2) < 125:
                p.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="url(#{u}h)" stroke-width="1" stroke-opacity=".32">'
                         f'<animate attributeName="x1" values="{seq(nodes[i], 0)}" dur="16s" repeatCount="indefinite"/><animate attributeName="y1" values="{seq(nodes[i], 1)}" dur="16s" repeatCount="indefinite"/>'
                         f'<animate attributeName="x2" values="{seq(nodes[j], 0)}" dur="16s" repeatCount="indefinite"/><animate attributeName="y2" values="{seq(nodes[j], 1)}" dur="16s" repeatCount="indefinite"/></line>')
    for i, fr in enumerate(nodes):
        col = [CY, VI, RO][i % 3]
        for r, o, c in ((6, .18, col), (2.6, .9, TXT)):
            p.append(f'<circle cx="{fr[0][0]:.1f}" cy="{fr[0][1]:.1f}" r="{r}" fill="{c}" opacity="{o}">'
                     f'<animate attributeName="cx" values="{seq(fr, 0)}" dur="16s" repeatCount="indefinite"/><animate attributeName="cy" values="{seq(fr, 1)}" dur="16s" repeatCount="indefinite"/></circle>')
    for base in (96, 262):
        vs = []
        for _ in range(3):
            a_ = [base + rnd.uniform(-40, 40) for _ in range(5)]
            vs.append(f"M0 {a_[0]:.0f} C160 {a_[1]:.0f},330 {a_[2]:.0f},500 {a_[3]:.0f} S840 {a_[4]:.0f},1000 {base + rnd.uniform(-30, 30):.0f}")
        p.append(f'<path d="{vs[0]}" fill="none" stroke="url(#{u}h)" stroke-width="1.3" opacity=".3"><animate attributeName="d" values="{vs[0]};{vs[1]};{vs[2]};{vs[0]}" dur="{rnd.uniform(14, 19):.0f}s" repeatCount="indefinite"/></path>')
    # role pill
    p.append(f'<rect x="382" y="30" width="236" height="32" rx="16" fill="#fff" fill-opacity=".06" stroke="#fff" stroke-opacity=".2"/>'
             f'<circle cx="402" cy="46" r="4" fill="{MI}"><animate attributeName="opacity" values="1;.25;1" dur="2s" repeatCount="indefinite"/></circle>'
             f'<circle cx="402" cy="46" r="4" fill="none" stroke="{MI}"><animate attributeName="r" values="4;11" dur="2s" repeatCount="indefinite"/><animate attributeName="opacity" values=".8;0" dur="2s" repeatCount="indefinite"/></circle>'
             f'<text x="418" y="51" font-size="12" letter-spacing="4" font-weight="600" fill="{TXT}">AI / ML ENGINEER</text>')
    # name with glow
    p.append(f'<text x="500" y="186" text-anchor="middle" font-size="118" font-weight="300" letter-spacing="-3" fill="url(#{u}name)" filter="url(#{u}ng)" opacity=".5">Nishika</text>')
    p.append(f'<g><animateTransform attributeName="transform" type="translate" from="0,22" to="0,0" dur="1.4s" fill="freeze"/>'
             f'<text x="500" y="186" text-anchor="middle" font-size="118" font-weight="300" letter-spacing="-3" fill="url(#{u}name)">Nishika'
             f'<animate attributeName="opacity" from="0" to="1" dur="1.4s" fill="freeze"/></text></g>')
    p.append(f'<rect x="380" y="212" width="240" height="2" rx="1" fill="url(#{u}ln)" opacity=".55"/>'
             f'<rect x="380" y="211" width="90" height="4" rx="2" fill="url(#{u}ln)"><animate attributeName="x" values="380;530;380" dur="4s" repeatCount="indefinite"/></rect>')
    # focus chips
    chips = [("Deep Learning", CY), ("Applied ML", VI), ("Data Systems", MI), ("Reinforcement Learning", RO)]
    widths = [len(t) * 7.2 + 44 for t, _ in chips]
    x = (W - (sum(widths) + 10 * (len(chips) - 1))) / 2
    for (t, c), w in zip(chips, widths):
        p.append(f'<rect x="{x:.0f}" y="236" width="{w:.0f}" height="30" rx="15" fill="{c}" fill-opacity=".1" stroke="{c}" stroke-opacity=".4"/>'
                 f'<circle cx="{x + 17:.0f}" cy="251" r="3.2" fill="{c}"/><text x="{x + 28:.0f}" y="256" font-size="13" font-weight="500" fill="{TXT}">{t}</text>')
        x += w + 10
    p.append(fade_ticker(["turning raw data into decisions.", "building models that learn.", "teaching machines to predict.", "shipping ML that works in the real world."],
                         500, 312, 16, f'text-anchor="middle" font-size="22" font-style="italic" fill="{TXT}" {SERIF}'))
    n = 52
    for i in range(n):
        env = math.sin(math.pi * (i + .5) / n) ** .8
        hs = [max(4, env * rnd.uniform(6, 34)) for _ in range(3)]
        hs.append(hs[0])
        x_ = 37 + i * 18
        p.append(f'<rect x="{x_}" width="8" rx="4" fill="url(#{u}h)" opacity=".75" y="{352 - hs[0] / 2:.1f}" height="{hs[0]:.1f}">'
                 f'<animate attributeName="height" values="{";".join(f"{h:.1f}" for h in hs)}" dur="{rnd.uniform(1.4, 2.8):.1f}s" repeatCount="indefinite"/>'
                 f'<animate attributeName="y" values="{";".join(f"{352 - h / 2:.1f}" for h in hs)}" dur="{rnd.uniform(1.4, 2.8):.1f}s" repeatCount="indefinite"/></rect>')
    return svg(W, H, "".join(p), defs)


# -------------------------------------------------------------- skill orbit
def orbit():
    W, H, u = 900, 545, "ob"
    cx, cy = 450, 275
    radii = [95, 160, 222]
    rnd = random.Random(5)
    ad, ab = aurora(u, W, H, .3)
    defs = (ad + f'<radialGradient id="{u}core"><stop offset="0" stop-color="{CY}"/><stop offset="1" stop-color="{VI}"/></radialGradient>'
            f'<radialGradient id="{u}halo"><stop offset="0" stop-color="{VI}" stop-opacity=".5"/><stop offset="1" stop-color="{VI}" stop-opacity="0"/></radialGradient>')
    p = [f'<rect width="{W}" height="{H}" fill="{INK}"/>', ab, stars(W, H, 50, 4)]
    p.append(f'<text x="30" y="40" font-size="13" letter-spacing="4" fill="{MUT}" font-weight="600">SKILL ORBIT</text>')
    p.append(f'<circle cx="{cx}" cy="{cy}" r="90" fill="url(#{u}halo)"><animate attributeName="r" values="80;100;80" dur="4s" repeatCount="indefinite"/></circle>')
    for R in radii:
        p.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="none" stroke="#4a4d99" stroke-opacity=".55" stroke-width="1.3" stroke-dasharray="2 7"/>')
    for ri, (rname, col, skills) in enumerate(SKILL_RINGS):
        R = radii[ri]
        dur = [46, 70, 96][ri] * (1 if ri % 2 == 0 else -1)
        spin_from, spin_to = (0, 360) if dur > 0 else (360, 0)
        d = abs(dur)
        nodes = []
        off = rnd.uniform(0, 360)
        for k, name in enumerate(skills):
            a = off + 360 / len(skills) * k
            w = len(name) * 7.2 + 20
            nodes.append(
                f'<g transform="rotate({a:.1f}) translate({R},0)"><g>'
                f'<animateTransform attributeName="transform" type="rotate" from="{-a:.1f}" to="{-a - (spin_to - spin_from):.1f}" dur="{d}s" repeatCount="indefinite"/>'
                f'<circle r="15" fill="{col}" opacity=".16"><animate attributeName="opacity" values=".1;.3;.1" dur="{rnd.uniform(2.5, 4):.1f}s" repeatCount="indefinite"/></circle>'
                f'<circle r="5.5" fill="{col}"/>'
                f'<rect x="{-w / 2:.1f}" y="14" width="{w:.1f}" height="22" rx="11" fill="#0d0e26" fill-opacity=".88" stroke="{col}" stroke-opacity=".4"/>'
                f'<text y="29" text-anchor="middle" font-size="12" font-weight="600" fill="{TXT}">{name}</text></g></g>')
        p.append(f'<g transform="translate({cx},{cy})"><g><animateTransform attributeName="transform" type="rotate" from="{spin_from}" to="{spin_to}" dur="{d}s" repeatCount="indefinite"/>{"".join(nodes)}</g></g>')
    p.append(f'<circle cx="{cx}" cy="{cy}" r="46" fill="url(#{u}core)"><animate attributeName="r" values="44;48;44" dur="3s" repeatCount="indefinite"/></circle>'
             f'<text x="{cx}" y="{cy + 10}" text-anchor="middle" font-size="28" font-weight="700" fill="#fff" letter-spacing="1">ML</text>')
    for i, (rname, col, _) in enumerate(SKILL_RINGS):
        y = 468 + i * 24
        p.append(f'<circle cx="38" cy="{y - 4}" r="5" fill="{col}"/><text x="52" y="{y}" font-size="12" letter-spacing="1.5" fill="{MUT}" font-weight="600">{rname}</text>')
    return svg(W, H, "".join(p), defs)


# ------------------------------------------------------------- neural net
def neural():
    W, H, u = 900, 430, "nn"
    rnd = random.Random(3)
    layers, xs, cols = [4, 6, 6, 3], [130, 330, 530, 720], [CY, VI, VI, RO]
    ys = lambda n: [210 + (i - (n - 1) / 2) * 48 for i in range(n)]
    ad, ab = aurora(u, W, H, .25)
    defs = (ad + f'<linearGradient id="{u}g" gradientUnits="userSpaceOnUse" x1="130" y1="0" x2="720" y2="0"><stop offset="0" stop-color="{CY}"/><stop offset=".5" stop-color="{VI}"/><stop offset="1" stop-color="{RO}"/></linearGradient>'
            f'<radialGradient id="{u}p"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'
            f'<linearGradient id="{u}bp" x1="0" x2="1"><stop offset="0" stop-color="{RO}"/><stop offset="1" stop-color="{RO}" stop-opacity="0"/></linearGradient>')
    p = [f'<rect width="{W}" height="{H}" fill="{INK}"/>', ab]
    edges = []
    for l in range(3):
        for y1 in ys(layers[l]):
            for y2 in ys(layers[l + 1]):
                edges.append((l, xs[l], y1, xs[l + 1], y2))
                p.append(f'<line x1="{xs[l]}" y1="{y1}" x2="{xs[l + 1]}" y2="{y2}" stroke="url(#{u}g)" stroke-width="1" stroke-opacity=".2"/>')
    for l in range(3):
        for (_, x1, y1, x2, y2) in rnd.sample([e for e in edges if e[0] == l], 14):
            dur = rnd.uniform(1.6, 3.0)
            b = l * 0.7 + rnd.uniform(0, 2.5)
            p.append(f'<circle r="7" fill="url(#{u}p)" opacity="0"><animateMotion path="M{x1} {y1} L{x2} {y2}" dur="{dur:.2f}s" begin="{b:.2f}s" repeatCount="indefinite"/>'
                     f'<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.15;.8;1" dur="{dur:.2f}s" begin="{b:.2f}s" repeatCount="indefinite"/></circle>')
    for l, n in enumerate(layers):
        for i, y in enumerate(ys(n)):
            x, c = xs[l], cols[l]
            b = l * 0.7 + rnd.uniform(0, .6)
            p.append(f'<circle cx="{x}" cy="{y}" r="19" fill="{c}" opacity=".08"/><circle cx="{x}" cy="{y}" r="12" fill="{INK}" stroke="{c}" stroke-width="1.6"/>'
                     f'<circle cx="{x}" cy="{y}" r="5" fill="{c}" opacity=".3"><animate attributeName="opacity" values=".25;1;.25" dur="2.6s" begin="{b:.2f}s" repeatCount="indefinite"/>'
                     f'<animate attributeName="r" values="4;6.5;4" dur="2.6s" begin="{b:.2f}s" repeatCount="indefinite"/></circle>')
            if l == 0:
                p.append(f'<text x="{x - 38}" y="{y + 4}" font-size="12" fill="{MUT}" text-anchor="end" {MONO}>x{i + 1}</text>')
    for i, (y, name, ws) in enumerate(zip(ys(3), ["happy", "neutral", "angry"], ["8;86;86;8", "60;18;6;60", "20;6;48;20"])):
        p.append(f'<text x="760" y="{y - 6}" font-size="13" font-weight="600" fill="{TXT}">{name}</text>'
                 f'<rect x="760" y="{y + 1}" width="100" height="7" rx="3.5" fill="{LINE}"/>'
                 f'<rect x="760" y="{y + 1}" width="40" height="7" rx="3.5" fill="{RO}"><animate attributeName="width" values="{ws}" dur="6s" repeatCount="indefinite"/></rect>')
    p.append(f'<text x="30" y="40" font-size="13" letter-spacing="4" fill="{MUT}" font-weight="600">INSIDE A NEURAL NETWORK</text>')
    p.append(fade_ticker(["loss 0.912", "loss 0.644", "loss 0.431", "loss 0.287", "loss 0.176", "loss 0.094"], 870, 40, 9,
                         f'text-anchor="end" font-size="15" fill="{RO}" {MONO}', frac=1.0))
    for x, name in zip(xs, ["input", "hidden", "hidden", "output"]):
        p.append(f'<text x="{x}" y="362" font-size="12" letter-spacing="2.5" fill="{MUT}" text-anchor="middle" font-weight="600">{name.upper()}</text>')
    p.append(f'<rect x="130" y="392" width="590" height="3" rx="1.5" fill="{LINE}"/>'
             f'<rect x="630" y="391" width="90" height="5" rx="2.5" fill="url(#{u}bp)"><animate attributeName="x" values="630;130" dur="3s" repeatCount="indefinite"/></rect>'
             f'<text x="130" y="416" font-size="12" fill="{MUT}">forward pass: signals flow right.  backpropagation: gradients flow back left.</text>')
    return svg(W, H, "".join(p), defs)


# ------------------------------------------------------------ robot fleet
def cells_on(wps):
    s = set()
    for (c0, r0), (c1, r1) in zip(wps, wps[1:]):
        for c in range(min(c0, c1), max(c0, c1) + 1):
            for r in range(min(r0, r1), max(r0, r1) + 1):
                s.add((c, r))
    return s


def fleet():
    CELL, COLS, ROWS, OY, u = 36, 24, 9, 46, "fl"
    W, H = COLS * CELL, OY + ROWS * CELL
    ctr = lambda c, r: (c * CELL + CELL / 2, OY + r * CELL + CELL / 2)
    A = [(1, 1), (1, 4), (6, 4), (6, 1), (11, 1), (11, 6), (16, 6), (16, 2), (21, 2), (21, 7), (22, 7)]
    B = [(2, 6), (9, 6), (9, 8), (2, 8), (2, 6)]
    C = [(13, 7), (19, 7), (19, 8), (13, 8), (13, 7)]
    pa = rpath([ctr(*w) for w in A], r=14)
    pb = rpath([ctr(*w) for w in B], closed=True, r=14)
    pc = rpath([ctr(*w) for w in C], closed=True, r=14)
    excl = cells_on(A) | cells_on(B) | cells_on(C)
    excl |= {(c, r) for c in range(2, 10) for r in range(6, 9)} | {(c, r) for c in range(13, 20) for r in range(7, 9)}
    free = [(c, r) for c in range(COLS) for r in range(ROWS) if (c, r) not in excl]
    random.Random(11).shuffle(free)
    obstacles = free[:30]
    defs = (f'<linearGradient id="{u}tr" gradientUnits="userSpaceOnUse" x1="0" x2="{W}" y1="0" y2="0"><stop offset="0" stop-color="{CY}"/><stop offset="1" stop-color="{VI}"/></linearGradient>'
            f'<linearGradient id="{u}ob" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d1e4a"/><stop offset="1" stop-color="#101128"/></linearGradient>'
            f'<filter id="{u}gl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>')
    bots = [(pa, 16, CY, True), (pb, 9, RO, False), (pc, 11, AM, False)]
    for i, (_, _, col, _) in enumerate(bots):
        defs += (f'<linearGradient id="{u}fan{i}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="92" y2="0"><stop offset="0" stop-color="{col}" stop-opacity=".45"/><stop offset="1" stop-color="{col}" stop-opacity="0"/></linearGradient>'
                 f'<linearGradient id="{u}bd{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{lerp(col, "#ffffff", .35)}"/><stop offset="1" stop-color="{col}"/></linearGradient>')
    p = [f'<rect width="{W}" height="{H}" fill="{INK}"/>', f'<rect y="{OY}" width="{W}" height="{ROWS * CELL}" fill="#0b0b1d"/>']
    for c in range(COLS + 1):
        for r in range(ROWS + 1):
            p.append(f'<circle cx="{c * CELL}" cy="{OY + r * CELL}" r="1.2" fill="#2a2b5c"/>')
    for c, r in obstacles:
        x, y = c * CELL + 4, OY + r * CELL + 4
        p.append(f'<rect x="{x}" y="{y}" width="{CELL - 8}" height="{CELL - 8}" rx="9" fill="url(#{u}ob)" stroke="#3a3b80" stroke-opacity=".6"/>')
    for d, col in ((pb, RO), (pc, AM)):
        p.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="1.5" stroke-dasharray="3 7" opacity=".45"/>')
    p.append(f'<path d="{pa}" fill="none" stroke="url(#{u}tr)" stroke-width="9" stroke-linecap="round" opacity=".5" filter="url(#{u}gl)" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100">'
             f'<animate attributeName="stroke-dashoffset" values="100;0;0" keyTimes="0;.85;1" dur="16s" repeatCount="indefinite"/></path>')
    p.append(f'<path d="{pa}" fill="none" stroke="url(#{u}tr)" stroke-width="2.6" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100">'
             f'<animate attributeName="stroke-dashoffset" values="100;0;0" keyTimes="0;.85;1" dur="16s" repeatCount="indefinite"/></path>')
    sx, sy = ctr(*A[0])
    gx, gy = ctr(*A[-1])
    for (x, y, col, lab) in ((sx, sy, MI, "START"), (gx, gy, AM, "GOAL")):
        p.append(f'<circle cx="{x}" cy="{y}" r="6" fill="{col}"/><circle cx="{x}" cy="{y}" r="8" fill="none" stroke="{col}" stroke-width="1.6">'
                 f'<animate attributeName="r" values="8;24" dur="2s" repeatCount="indefinite"/><animate attributeName="opacity" values=".9;0" dur="2s" repeatCount="indefinite"/></circle>'
                 f'<text x="{x}" y="{y + 36}" text-anchor="middle" font-size="10.5" letter-spacing="2" fill="{col}" font-weight="700">{lab}</text>')
    for i, (path, dur, col, keyed) in enumerate(bots):
        kp = ' keyPoints="0;1;1" keyTimes="0;.85;1" calcMode="linear"' if keyed else ""
        p.append(f'<g><animateMotion path="{path}" dur="{dur}s" rotate="auto" repeatCount="indefinite"{kp}/>'
                 f'<g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="2.8s" repeatCount="indefinite"/>'
                 f'<path d="M0 0 L89 -24 A92 92 0 0 1 89 24 Z" fill="url(#{u}fan{i})"/></g>'
                 f'<rect x="-8" y="-11" width="9" height="3.5" rx="1.5" fill="#cfd4ff"/><rect x="-8" y="7.5" width="9" height="3.5" rx="1.5" fill="#cfd4ff"/>'
                 f'<rect x="-12" y="-8" width="24" height="16" rx="6" fill="url(#{u}bd{i})" stroke="#fff" stroke-opacity=".5"/>'
                 f'<circle cx="-2" cy="0" r="4" fill="#0b0b1d" stroke="#fff" stroke-opacity=".6"/><circle cx="9" cy="0" r="2.2" fill="#fff"/></g>')
    p.append(f'<text x="18" y="28" font-size="13" letter-spacing="4" fill="{MUT}" font-weight="600">ROBOTS IN THE FIELD</text>'
             f'<text x="{W - 18}" y="28" text-anchor="end" font-size="12.5" fill="{MUT}" {MONO}>A* path planning  |  LiDAR sweep  |  3 robots</text>')
    return svg(W, H, "".join(p), defs)


# ------------------------------------------------------- gradient descent
def descent():
    W, H, u = 900, 430, "gd"
    rnd = random.Random(12)
    mx, my = 690, 285
    ad, ab = aurora(u, W, H, .3)
    defs = (ad + f'<radialGradient id="{u}basin" cx="{mx}" cy="{my}" r="320" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="{CY}" stop-opacity=".4"/><stop offset=".5" stop-color="{VI}" stop-opacity=".12"/><stop offset="1" stop-color="{RO}" stop-opacity="0"/></radialGradient>'
            f'<linearGradient id="{u}path" gradientUnits="userSpaceOnUse" x1="100" x2="700" y1="0" y2="0"><stop offset="0" stop-color="{RO}"/><stop offset="1" stop-color="{MI}"/></linearGradient>'
            f'<radialGradient id="{u}ball"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>')
    p = [f'<rect width="{W}" height="{H}" fill="{INK}"/>', ab, f'<rect width="{W}" height="{H}" fill="url(#{u}basin)"/>']
    for i in range(13):
        t = i / 12
        col = lerp(CY, RO, t)
        p.append(f'<ellipse cx="{mx}" cy="{my}" rx="{34 + i * 44}" ry="{20 + i * 29}" transform="rotate(-20 {mx} {my})" fill="none" stroke="{col}" stroke-width="1.3" opacity="{0.7 - t * .5:.2f}"/>')
    for i in range(4):
        p.append(f'<ellipse cx="300" cy="345" rx="{20 + i * 22}" ry="{12 + i * 14}" transform="rotate(-15 300 345)" fill="none" stroke="{AM}" stroke-width="1" stroke-dasharray="3 5" opacity="{0.55 - i * .1:.2f}"/>')
    p.append(f'<text x="300" y="276" text-anchor="middle" font-size="12" fill="{AM}" opacity=".85">local minimum</text>')
    pts = []
    sx, sy = 110, 90
    for k in range(31):
        t = k / 30
        e = t ** .85
        x = sx + (mx - sx) * e
        y = sy + (my - sy) * e
        amp = (1 - t) ** 1.2
        pts.append((x + math.sin(t * 11) * 22 * amp * .4 + rnd.uniform(-1, 1) * 16 * amp,
                    y + math.sin(t * 9 + 1) * 34 * amp + rnd.uniform(-1, 1) * 14 * amp))
    pts[-1] = (mx, my)
    d = smooth(pts)
    p.append(f'<path d="{d}" fill="none" stroke="url(#{u}path)" stroke-width="2.6" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100">'
             f'<animate attributeName="stroke-dashoffset" values="100;0;0" keyTimes="0;.8;1" dur="11s" repeatCount="indefinite"/></path>')
    p.append(f'<g><animateMotion path="{d}" dur="11s" keyPoints="0;1;1" keyTimes="0;.8;1" calcMode="linear" repeatCount="indefinite"/>'
             f'<circle r="18" fill="url(#{u}ball)"/><circle r="5.5" fill="#fff"/></g>')
    p.append(f'<circle cx="{sx}" cy="{sy}" r="5" fill="{RO}"/><text x="{sx + 12}" y="{sy - 10}" font-size="12" fill="{RO}">random init</text>')
    p.append(f'<circle cx="{mx}" cy="{my}" r="8" fill="none" stroke="{MI}" stroke-width="2"><animate attributeName="r" values="8;30" dur="2.2s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="2.2s" repeatCount="indefinite"/></circle>'
             f'<text x="{mx}" y="{my + 62}" text-anchor="middle" font-size="12" fill="{MI}" font-weight="600" opacity="0">global minimum'
             f'<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.78;.84;.97;1" dur="11s" repeatCount="indefinite"/></text>')
    p.append(f'<text x="30" y="40" font-size="13" letter-spacing="4" fill="{MUT}" font-weight="600">LEARNING BY GRADIENT DESCENT</text>')
    p.append(fade_ticker(["step 0   loss 2.410", "step 10  loss 1.320", "step 25  loss 0.610", "step 40  loss 0.240", "step 60  loss 0.071", "converged"], 870, 40, 11,
                         f'text-anchor="end" font-size="15" fill="{TXT}" {MONO}', frac=.8))
    p.append(f'<text x="30" y="{H - 18}" font-size="12" fill="{MUT}">the optimizer rolls downhill across the loss surface, one step at a time.</text>')
    return svg(W, H, "".join(p), defs)


# ------------------------------------------------------------ project cards
def vis_palette(u, acc):
    rnd = random.Random(21)
    cols = [RO, AM, MI, CY, VI]
    cxs = [60 + i * 80 for i in range(5)]
    b = []
    for k, x in enumerate(cxs):
        b.append(f'<circle cx="{x}" cy="58" r="30" fill="{cols[k]}" opacity="0"><animate attributeName="opacity" values="0;0;.16;.16;0;0" keyTimes="0;.1;.42;.7;.95;1" dur="7s" repeatCount="indefinite"/></circle>')
    for _ in range(80):
        k = rnd.randrange(5)
        sx, sy = rnd.uniform(14, 426), rnd.uniform(12, 98)
        a, rr = rnd.uniform(0, 6.283), rnd.uniform(0, 26)
        tx, ty = cxs[k] + math.cos(a) * rr, 58 + math.sin(a) * rr * .8
        kt = 'keyTimes="0;.1;.42;.7;.95;1" dur="7s" repeatCount="indefinite"'
        b.append(f'<circle cx="{sx:.1f}" cy="{sy:.1f}" r="{rnd.uniform(2.2, 3.8):.1f}" fill="{cols[k]}" opacity=".9">'
                 f'<animate attributeName="cx" values="{sx:.1f};{sx:.1f};{tx:.1f};{tx:.1f};{sx:.1f};{sx:.1f}" {kt}/>'
                 f'<animate attributeName="cy" values="{sy:.1f};{sy:.1f};{ty:.1f};{ty:.1f};{sy:.1f};{sy:.1f}" {kt}/></circle>')
    for k, x in enumerate(cxs):
        b.append(f'<circle cx="{x}" cy="58" r="6" fill="none" stroke="#fff" stroke-width="1.5" opacity="0"><animate attributeName="opacity" values="0;0;.9;.9;0;0" keyTimes="0;.2;.45;.7;.9;1" dur="7s" repeatCount="indefinite"/></circle>')
    return "", "".join(b)


def vis_speech(u, acc):
    rnd = random.Random(4)
    n = 44
    defs = f'<linearGradient id="{u}wv" gradientUnits="userSpaceOnUse" x1="0" x2="440" y1="0" y2="0"><stop offset="0" stop-color="{CY}"/><stop offset=".5" stop-color="{VI}"/><stop offset="1" stop-color="{RO}"/></linearGradient>'
    b = []
    for i in range(n):
        env = math.sin(math.pi * (i + .5) / n) ** .7
        hs = [max(5, env * rnd.uniform(14, 74)) for _ in range(4)]
        hs.append(hs[0])
        dur = rnd.uniform(1.1, 2.4)
        b.append(f'<rect x="{18 + i * 9.5:.1f}" width="5" rx="2.5" fill="url(#{u}wv)" opacity=".92" y="{55 - hs[0] / 2:.1f}" height="{hs[0]:.1f}">'
                 f'<animate attributeName="height" values="{";".join(f"{h:.1f}" for h in hs)}" dur="{dur:.1f}s" repeatCount="indefinite"/>'
                 f'<animate attributeName="y" values="{";".join(f"{55 - h / 2:.1f}" for h in hs)}" dur="{dur:.1f}s" repeatCount="indefinite"/></rect>')
    b.append(fade_ticker(["happy  0.91", "calm  0.84", "angry  0.77", "sad  0.88"], 18, 24, 10, f'fill="{TXT}" font-size="11.5" font-weight="600" {MONO}'))
    return defs, "".join(b)


def vis_water(u, acc):
    N = [(30, 70), (100, 32), (105, 92), (180, 60), (250, 28), (255, 92), (330, 56), (400, 32), (405, 88)]
    E = [(0, 1), (0, 2), (1, 3), (2, 3), (3, 4), (3, 5), (4, 6), (5, 6), (6, 7), (6, 8)]
    b = [f'<rect x="8" y="46" width="22" height="50" rx="5" fill="{BL}" opacity=".18"/>'
         f'<rect x="8" y="64" width="22" height="32" rx="5" fill="{BL}" opacity=".5"><animate attributeName="y" values="64;56;64" dur="4s" repeatCount="indefinite"/><animate attributeName="height" values="32;40;32" dur="4s" repeatCount="indefinite"/></rect>']
    for (a, c) in E:
        (x1, y1), (x2, y2) = N[a], N[c]
        b.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#16356b" stroke-width="7" stroke-linecap="round"/>'
                 f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{CY}" stroke-width="2.4" stroke-dasharray="5 11" stroke-linecap="round">'
                 f'<animate attributeName="stroke-dashoffset" from="0" to="-16" dur="1.1s" repeatCount="indefinite"/></line>')
    for i, (x, y) in enumerate(N):
        b.append(f'<circle cx="{x}" cy="{y}" r="6.5" fill="{INK}" stroke="{BL}" stroke-width="2"/>')
    b.append(f'<circle cx="255" cy="92" r="7" fill="none" stroke="{RO}" stroke-width="2" opacity="0"><animate attributeName="r" values="7;22" dur="2.4s" begin="1s" repeatCount="indefinite"/>'
             f'<animate attributeName="opacity" values="0;.9;0" dur="2.4s" begin="1s" repeatCount="indefinite"/></circle>')
    b.append(fade_ticker(["pressure 3.2 bar", "demand forecast +4%", "leak risk: node 6"], 420, 102, 9, f'text-anchor="end" fill="{TXT}" font-size="11" font-weight="600" {MONO}'))
    return "", "".join(b)


def vis_txn(u, acc):
    rnd = random.Random(9)
    b = [f'<path d="M0 82 C40 62,80 92,120 58 S200 74,240 44 S320 78,360 48 S420 62,440 54 V110 H0Z" fill="{AM}" opacity=".09"/>'
         f'<path d="M0 82 C40 62,80 92,120 58 S200 74,240 44 S320 78,360 48 S420 62,440 54" fill="none" stroke="{AM}" stroke-width="1.5" opacity=".5"/>']
    for _ in range(70):
        x, y = rnd.gauss(170, 62), rnd.gauss(58, 14)
        b.append(f'<circle cx="{x:.1f}" cy="{min(max(y, 12), 98):.1f}" r="{rnd.uniform(1.8, 3):.1f}" fill="{CY}" opacity=".75"><animate attributeName="opacity" values=".35;.9;.35" dur="{rnd.uniform(2, 5):.1f}s" begin="-{rnd.uniform(0, 4):.1f}s" repeatCount="indefinite"/></circle>')
    for i, (x, y) in enumerate([(372, 22), (398, 90), (318, 96), (52, 16)]):
        b.append(f'<circle cx="{x}" cy="{y}" r="4" fill="{RO}"/><circle cx="{x}" cy="{y}" r="6" fill="none" stroke="{RO}" stroke-width="1.6"><animate attributeName="r" values="6;18" dur="2s" begin="{i * .5}s" repeatCount="indefinite"/>'
                 f'<animate attributeName="opacity" values=".9;0" dur="2s" begin="{i * .5}s" repeatCount="indefinite"/></circle>')
    b.append(f'<text x="372" y="40" text-anchor="middle" font-size="10" fill="{RO}" font-weight="700" letter-spacing="1.5">FLAGGED</text>')
    b.append(f'<rect y="0" width="2" height="110" fill="{AM}" opacity=".5"><animate attributeName="x" values="0;440" dur="5s" repeatCount="indefinite"/></rect>')
    return "", "".join(b)


def vis_agri(u, acc):
    rnd = random.Random(14)
    b = []
    for _ in range(46):
        c = rnd.choice(["#3f7d4e", "#5aa469", "#b58a35", "#8aa84a"])
        ex, ey = rnd.uniform(10, 430), rnd.uniform(10, 100)
        b.append(f'<ellipse cx="{ex:.0f}" cy="{ey:.0f}" rx="{rnd.uniform(7, 13):.1f}" ry="{rnd.uniform(3, 5.5):.1f}" transform="rotate({rnd.uniform(0, 180):.0f} {ex:.0f} {ey:.0f})" fill="{c}" opacity=".5"/>')
    tg = [(40, 40, 84, 50, "silage  OK  0.94"), (190, 48, 96, 46, "mold  0.03"), (322, 36, 92, 54, "protein  est.")]
    xs = ";".join(str(t[0]) for t in [tg[0], tg[0], tg[1], tg[1], tg[2], tg[2], tg[0]])
    ys = ";".join(str(t[1]) for t in [tg[0], tg[0], tg[1], tg[1], tg[2], tg[2], tg[0]])
    ws = ";".join(str(t[2]) for t in [tg[0], tg[0], tg[1], tg[1], tg[2], tg[2], tg[0]])
    hs = ";".join(str(t[3]) for t in [tg[0], tg[0], tg[1], tg[1], tg[2], tg[2], tg[0]])
    kt = 'keyTimes="0;.28;.36;.62;.70;.94;1" dur="9s" repeatCount="indefinite"'
    b.append(f'<rect x="40" y="40" width="84" height="50" rx="7" fill="{MI}" fill-opacity=".1" stroke="{MI}" stroke-width="2">'
             f'<animate attributeName="x" values="{xs}" {kt}/><animate attributeName="y" values="{ys}" {kt}/><animate attributeName="width" values="{ws}" {kt}/><animate attributeName="height" values="{hs}" {kt}/></rect>')
    wins = [(0.0, .30), (.34, .64), (.68, .96)]
    for i, (x, y, w, h, label) in enumerate(tg):
        s_, e_ = wins[i]
        pts = [(0, 0)] if s_ == 0 else [(0, 0), (s_, 0)]
        pts += [(s_ + .03, 1), (e_ - .03, 1), (e_, 0), (1, 0)]
        kt = ";".join(f"{t:.2f}" for t, _ in pts)
        vv = ";".join(str(v) for _, v in pts)
        b.append(f'<g opacity="0"><rect x="{x}" y="{y - 20}" width="{len(label) * 6.6 + 14:.0f}" height="17" rx="8.5" fill="{MI}"/>'
                 f'<text x="{x + 7}" y="{y - 8}" font-size="10.5" font-weight="700" fill="{INK}" {MONO}>{label}</text>'
                 f'<animate attributeName="opacity" values="{vv}" keyTimes="{kt}" dur="9s" repeatCount="indefinite"/></g>')
    b.append(f'<rect x="0" width="440" height="2" fill="{MI}" opacity=".35"><animate attributeName="y" values="0;108;0" dur="5s" repeatCount="indefinite"/></rect>')
    return "", "".join(b)


def vis_cta(u, acc):
    b = []
    for i in range(3):
        b.append(f'<circle cx="220" cy="55" r="10" fill="none" stroke="{VI}" stroke-width="1.6"><animate attributeName="r" values="12;70" dur="3.6s" begin="{i * 1.2}s" repeatCount="indefinite"/>'
                 f'<animate attributeName="opacity" values=".8;0" dur="3.6s" begin="{i * 1.2}s" repeatCount="indefinite"/></circle>')
    b.append(f'<circle cx="220" cy="55" r="22" fill="{VI}" opacity=".9"/><rect x="212" y="53.5" width="16" height="3" rx="1.5" fill="#fff"/><rect x="218.5" y="47" width="3" height="16" rx="1.5" fill="#fff"><animateTransform attributeName="transform" type="rotate" values="0 220 55;90 220 55" dur="4s" repeatCount="indefinite"/></rect>')
    return "", "".join(b)


def vis_rl(u, acc):
    cell_w, cell_h = 40, 36
    ctr = lambda c, r: (20 + cell_w * c, 19 + cell_h * r)
    path = [(0, 1), (2, 1), (2, 0), (5, 0), (5, 2), (8, 2), (8, 1), (10, 1)]
    obs = {(3, 1), (4, 1), (4, 2), (6, 0), (6, 1), (7, 1), (2, 2), (9, 2), (9, 0)}
    d = rpath([ctr(*q) for q in path], r=12)
    defs = (f'<linearGradient id="{u}tr" gradientUnits="userSpaceOnUse" x1="0" x2="440" y1="0" y2="0"><stop offset="0" stop-color="{VI}"/><stop offset="1" stop-color="{acc}"/></linearGradient>'
            f'<radialGradient id="{u}ag"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>')
    b = []
    for c in range(11):
        for r in range(3):
            x, y = c * cell_w, 1 + r * cell_h
            if (c, r) in obs:
                b.append(f'<rect x="{x + 3}" y="{y + 3}" width="{cell_w - 6}" height="{cell_h - 6}" rx="7" fill="#0a0a1a" stroke="{acc}" stroke-opacity=".25"/>')
            else:
                b.append(f'<rect x="{x + 3}" y="{y + 3}" width="{cell_w - 6}" height="{cell_h - 6}" rx="7" fill="{acc}" opacity="{0.03 + 0.11 * c / 10:.3f}"/>')
    b.append(f'<path d="{d}" fill="none" stroke="url(#{u}tr)" stroke-width="7" stroke-linecap="round" opacity=".25" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"><animate attributeName="stroke-dashoffset" values="100;0;0" keyTimes="0;.8;1" dur="8s" repeatCount="indefinite"/></path>')
    b.append(f'<path d="{d}" fill="none" stroke="url(#{u}tr)" stroke-width="2.4" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"><animate attributeName="stroke-dashoffset" values="100;0;0" keyTimes="0;.8;1" dur="8s" repeatCount="indefinite"/></path>')
    gx, gy = ctr(10, 1)
    b.append(f'<circle cx="{gx}" cy="{gy}" r="7" fill="{AM}"/><circle cx="{gx}" cy="{gy}" r="8" fill="none" stroke="{AM}" stroke-width="1.6"><animate attributeName="r" values="8;22" dur="1.8s" repeatCount="indefinite"/><animate attributeName="opacity" values=".9;0" dur="1.8s" repeatCount="indefinite"/></circle>')
    b.append(f'<g><animateMotion path="{d}" dur="8s" keyPoints="0;1;1" keyTimes="0;.8;1" calcMode="linear" repeatCount="indefinite"/><circle r="15" fill="url(#{u}ag)"/><circle r="5" fill="#fff"/></g>')
    b.append(fade_ticker(["episode 1   reward -12.0", "episode 40  reward +2.1", "episode 120 reward +9.4"], 424, 102, 8, f'text-anchor="end" fill="{TXT}" font-size="10.5" font-weight="600" {MONO}', frac=.8))
    return defs, "".join(b)


def card(n, label, title, d1, d2, tags, acc, visual, url, link_text="Open repo"):
    W, H, u = 440, 272, f"c{n}"
    vd, vb = visual(u, acc)
    defs = (f'<clipPath id="{u}clip"><path d="M0 20Q0 0 20 0H420Q440 0 440 20V110H0Z"/></clipPath>'
            f'<linearGradient id="{u}bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#15163d"/><stop offset="1" stop-color="#0a0a1a"/></linearGradient>'
            f'<linearGradient id="{u}st" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{acc}" stop-opacity=".75"/><stop offset=".5" stop-color="{acc}" stop-opacity=".12"/><stop offset="1" stop-color="{acc}" stop-opacity=".45"/></linearGradient>'
            f'<linearGradient id="{u}band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{acc}" stop-opacity=".2"/><stop offset="1" stop-color="{acc}" stop-opacity=".03"/></linearGradient>' + vd)
    p = [f'<rect x=".75" y=".75" width="438.5" height="270.5" rx="20" fill="url(#{u}bg)" stroke="url(#{u}st)" stroke-width="1.5"/>',
         f'<g clip-path="url(#{u}clip)"><rect width="440" height="110" fill="url(#{u}band)"/>{vb}</g>',
         f'<line x1="0" y1="110.5" x2="440" y2="110.5" stroke="{acc}" stroke-opacity=".25"/>',
         f'<text x="24" y="138" font-size="11" letter-spacing="2.5" fill="{acc}" font-weight="700">{label}</text>',
         f'<text x="24" y="166" font-size="23" font-weight="650" fill="{TXT}">{title}</text>',
         f'<text x="24" y="190" font-size="13.5" fill="{MUT}">{d1}</text><text x="24" y="209" font-size="13.5" fill="{MUT}">{d2}</text>']
    x = 24
    for t in tags:
        w = 7.4 * len(t) + 22
        p.append(f'<rect x="{x:.0f}" y="224" width="{w:.0f}" height="24" rx="12" fill="{acc}" fill-opacity=".12" stroke="{acc}" stroke-opacity=".35"/>'
                 f'<text x="{x + w / 2:.0f}" y="240" text-anchor="middle" font-size="10.5" font-weight="700" letter-spacing=".8" fill="{acc}">{t}</text>')
        x += w + 8
    p.append(f'<text x="402" y="240" text-anchor="end" font-size="12.5" font-weight="600" fill="{TXT}">{link_text}</text>'
             f'<path d="M410 235H424M419 230L424 235L419 240" fill="none" stroke="{TXT}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'
             f'<animateTransform attributeName="transform" type="translate" values="0,0;4,0;0,0" dur="1.6s" repeatCount="indefinite"/></path>')
    p.append(f'<rect x=".75" y=".75" width="438.5" height="270.5" rx="20" fill="none" stroke="{acc}" stroke-width="2.4" stroke-linecap="round" pathLength="100" stroke-dasharray="12 88">'
             f'<animate attributeName="stroke-dashoffset" from="0" to="-100" dur="7s" begin="-{n * 1.1:.1f}s" repeatCount="indefinite"/></rect>')
    return svg(W, H, "".join(p), defs)


PROJECTS = [
    ("01  ·  PROJECT", "Palette Generator", "K-Means clustering pulls color palettes", "straight out of images.", ["PYTHON", "K-MEANS", "ML"], RO, vis_palette),
    ("02  ·  PROJECT", "Speech Emotion Recognition", "Recognising human emotion from", "speech audio with machine learning.", ["PYTHON", "AUDIO", "ML"], CY, vis_speech),
    ("03  ·  PROJECT", "WorldSim", "AI/ML digital twin of a water", "distribution network.", ["PYTHON", "ML", "DIGITAL TWIN"], BL, vis_water),
    ("04  ·  PROJECT", "Transaction Intelligence", "End-to-end financial analytics with", "ML-powered fraud detection.", ["PYTHON", "ML", "FRAUD"], AM, vis_txn),
    ("05  ·  PROJECT", "AgriFeed", "Instant cattle feed and silage quality", "analysis via computer vision + Gemini.", ["VISION", "GEMINI", "SIH"], MI, vis_agri),
    ("06  ·  PROJECT", "NeuralQuest", "Adaptive autonomous AI exploring deep", "reinforcement learning for navigation.", ["PYTHON", "DEEP RL", "AGENTS"], OR, vis_rl),
    ("NEXT  ·  YOU?", "Your idea here", "Got a dataset, a problem or a team?", "Let's build the next one together.", ["IDEAS", "TEAMS", "HACKATHONS"], VI, vis_cta),
]


# -------------------------------------------------------------------- footer
def footer():
    W, H, u = 1000, 250, "ft"
    ad, ab = aurora(u, W, H, .5)
    wave = []
    rnd = random.Random(2)
    for _ in range(3):
        a = [205 + rnd.uniform(-26, 26) for _ in range(5)]
        wave.append(f"M0 {a[0]:.0f} C170 {a[1]:.0f},330 {a[2]:.0f},500 {a[3]:.0f} S830 {a[4]:.0f},1000 {205 + rnd.uniform(-18, 18):.0f}")
    defs = (ad + f'<linearGradient id="{u}h" gradientUnits="userSpaceOnUse" x1="0" x2="1000" y1="0" y2="0"><stop offset="0" stop-color="{VI}"/><stop offset=".5" stop-color="{CY}"/><stop offset="1" stop-color="{RO}"/></linearGradient>'
            f'<linearGradient id="{u}t" gradientUnits="userSpaceOnUse" x1="200" y1="0" x2="600" y2="0" spreadMethod="reflect"><stop offset="0" stop-color="{TXT}"/><stop offset=".5" stop-color="{CY}"/><stop offset="1" stop-color="{VI}"/>'
            f'<animate attributeName="x1" values="200;1000" dur="12s" repeatCount="indefinite"/><animate attributeName="x2" values="600;1400" dur="12s" repeatCount="indefinite"/></linearGradient>'
            f'<filter id="{u}gl" x="-5%" y="-100%" width="110%" height="300%"><feGaussianBlur stdDeviation="6"/></filter>')
    p = [f'<rect width="{W}" height="{H}" fill="{INK}"/>', ab, stars(W, H, 30, 6)]
    for stroke, extra in (("", f'filter="url(#{u}gl)" opacity=".7" stroke-width="6"'), ("", 'stroke-width="2"')):
        p.append(f'<path d="{wave[0]}" fill="none" stroke="url(#{u}h)" {extra}><animate attributeName="d" values="{wave[0]};{wave[1]};{wave[2]};{wave[0]}" dur="12s" repeatCount="indefinite"/></path>')
    p.append(f'<text x="500" y="98" text-anchor="middle" font-size="46" font-weight="300" letter-spacing="-1" fill="url(#{u}t)">Let\'s build something intelligent.</text>')
    p.append(f'<text x="500" y="140" text-anchor="middle" font-size="16" fill="{MUT}">Have a dataset, a problem or a team? Say hello.</text>')
    return svg(W, H, "".join(p), defs)


def main():
    for f in os.listdir(OUT):
        if f.endswith(".svg"):
            os.remove(os.path.join(OUT, f))
    files = {"banner": banner(), "skills": orbit(), "neural-net": neural(), "descent": descent(), "footer": footer()}
    for i, pr in enumerate(PROJECTS, 1):
        label, title, d1, d2, tags, acc, vis = pr
        files[f"project-{i}"] = card(i, label, title, d1, d2, tags, acc, vis, "", link_text="Open repo" if i < len(PROJECTS) else "Say hello")
    for name, s in files.items():
        with open(os.path.join(OUT, name + ".svg"), "w") as f:
            f.write(s)
    order = ["banner", "skills", "neural-net", "descent"] + [f"project-{i}" for i in range(1, len(PROJECTS) + 1)] + ["footer"]
    page = ['<!doctype html><meta charset="utf-8"><title>Profile asset preview</title><style>svg{max-width:100%;height:auto;display:block}'
            '.g{display:grid;grid-template-columns:repeat(2,minmax(0,440px));gap:16px}</style>'
            '<body style="margin:0;background:#04040a;padding:24px;display:flex;flex-direction:column;align-items:center;gap:22px">']
    for n in order[:4]:
        page.append(f'<div style="max-width:100%">{files[n]}</div>')
    page.append('<div class="g">' + "".join(files[n] for n in order[4:-1]) + "</div>")
    page.append(f'<div style="max-width:100%">{files["footer"]}</div></body>')
    with open(os.path.join(HERE, "..", "preview.html"), "w") as f:
        f.write("".join(page))
    print("wrote", len(files), "svgs to", OUT)


if __name__ == "__main__":
    main()
