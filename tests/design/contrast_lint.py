#!/usr/bin/env python3
"""RIVEN theme token linter: WCAG 2.x contrast checks for every themes/*/tokens.json.

Exit status 1 if any required pair falls below its minimum.
Usage: python3 tests/design/contrast_lint.py [themes-dir]
"""
import json
import sys
from pathlib import Path

# (foreground token, background token, minimum ratio, reason)
PAIRS = [
    ("fg.primary", "bg.obsidian", 7.0, "headings / primary text"),
    ("fg.primary", "bg.surface", 7.0, "primary text in windows"),
    ("fg.silver", "bg.surface", 4.5, "body text"),
    ("fg.silver", "bg.raised", 4.5, "body text in menus"),
    ("fg.muted", "bg.obsidian", 4.5, "secondary text"),
    ("fg.muted", "bg.surface", 4.5, "secondary text in windows"),
    ("accent.text", "bg.surface", 4.5, "violet text, icons, focus ring"),
    ("fg.on-accent", "accent", 4.5, "text on Royal Violet fills"),
    ("signal.ok", "bg.surface", 3.0, "status indicator"),
    ("signal.warn", "bg.surface", 3.0, "status indicator"),
    ("signal.danger", "bg.surface", 3.0, "status indicator"),
]


def luminance(hex_colour: str) -> float:
    h = hex_colour.lstrip("#")
    channels = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def contrast(a: str, b: str) -> float:
    la, lb = sorted((luminance(a), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def main() -> int:
    themes_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / "themes"
    files = sorted(themes_dir.glob("*/tokens.json"))
    if not files:
        print(f"no themes found under {themes_dir}")
        return 1
    failures = 0
    for f in files:
        theme = json.loads(f.read_text(encoding="utf-8"))
        colours = theme["color"]
        print(f"theme {theme['name']}")
        for fg, bg, minimum, reason in PAIRS:
            if fg not in colours or bg not in colours:
                print(f"  FAIL {fg} on {bg}: token missing")
                failures += 1
                continue
            ratio = contrast(colours[fg], colours[bg])
            status = "ok  " if ratio >= minimum else "FAIL"
            failures += status == "FAIL"
            print(f"  {status} {fg:<14} on {bg:<11} {ratio:5.2f}:1 (min {minimum}:1, {reason})")
    print(f"{len(files)} theme(s), {failures} failure(s)")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
