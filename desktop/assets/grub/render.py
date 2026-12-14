"""Build the GRUB artwork from the same mark and orbit motif as the desktop."""
import math
import random
import re
import subprocess
import sys
from pathlib import Path

BRAND = Path(__file__).resolve().parents[3] / "assets" / "branding"


def paths(name):
    source = (BRAND / name).read_text(encoding="utf-8")
    return re.search(r"<svg[^>]*>(.*)</svg>", source, re.S).group(1)


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'


def background(accent):
    rng = random.Random(761)
    stars = "".join(
        f'<circle cx="{rng.randrange(975, 1920)}" cy="{rng.randrange(1080)}" r="{rng.choice([0.7,1,1.4])}" opacity="{rng.uniform(.15,.6):.2f}"/>'
        for _ in range(185)
    )
    rings = []
    for i, radius in enumerate([210, 330, 480, 635]):
        theta = 0.45 + 1.67 * i
        x, y = round(radius * math.cos(theta)), round(radius * 0.48 * math.sin(theta))
        rings.append(f'<ellipse rx="{radius}" ry="{radius * 0.48}" fill="none" stroke="#A879FF" stroke-opacity="{.45 - .08*i:.2f}" stroke-width="2"/>')
        rings.append(f'<circle cx="{x}" cy="{y}" r="14" fill="{accent}" opacity=".35"/><circle cx="{x}" cy="{y}" r="5" fill="#E8E5F0"/>')
    mark = paths("riven-mark.svg").replace("#713BDE", "#E8E5F0")
    word = paths("riven-wordmark.svg")
    return svg(1920, 1080, f"""
    <defs>
      <radialGradient id="sky" cx=".78" cy=".46" r=".55">
        <stop stop-color="{accent}" stop-opacity=".64"/>
        <stop offset=".48" stop-color="{accent}" stop-opacity=".2"/>
        <stop offset="1" stop-color="#09090F" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="shade">
        <stop stop-color="#09090F"/><stop offset=".48" stop-color="#09090F" stop-opacity=".95"/>
        <stop offset=".72" stop-color="#09090F" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect width="1920" height="1080" fill="#09090F"/>
    <rect width="1920" height="1080" fill="url(#sky)"/>
    <g fill="#E8E5F0">{stars}</g>
    <g transform="translate(1498 497) rotate(-17)">{''.join(rings)}</g>
    <rect width="1920" height="1080" fill="url(#shade)"/>
    <g transform="translate(1354 353) scale(3)">{mark}</g>
    <g transform="translate(154 143) scale(2.15)">{word}</g>
    <path d="M154 242 H1060" stroke="#2E2D40" stroke-width="2"/>
    <path d="M154 242 H234" stroke="#A879FF" stroke-width="3"/>
    """)


def artwork(accent):
    yield "background", background(accent)
    for name, fill in (("bar_c", "#2E2D40"), ("hl_c", "#A879FF")):
        yield name, svg(4, 4, f'<rect width="4" height="4" fill="{fill}"/>')
    for part in ("w", "c", "e"):
        edge = '<rect width="4" height="40" fill="#A879FF"/>' if part == "w" else ""
        yield "select_" + part, svg(10, 40, f'<rect width="10" height="40" fill="{accent}" fill-opacity=".38"/>{edge}')


if __name__ == "__main__":
    destination = Path(sys.argv[1])
    for name, data in artwork(sys.argv[2]):
        subprocess.run(["rsvg-convert", "-o", str(destination / (name + ".png"))],
                       input=data.encode(), check=True)
