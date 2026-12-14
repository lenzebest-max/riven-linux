#!/usr/bin/env python3
"""RIVEN Plan 01 Task 3: themes/riven/tokens.json and ui/Theme.qml must agree, and the
Midnight/Violet palette must keep its contrast promises. Exit 1 on any failure."""
import json, re, sys
sys.dont_write_bytecode = True
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).parent))
from contrast_lint import contrast  # noqa: E402

# token name -> Theme.qml property
MAP = {"bg.obsidian": "voidc", "bg.surface": "surface", "bg.raised": "raised", "bg.raised2": "raised2",
       "line.graphite": "graphite", "fg.muted": "muted", "fg.silver": "silver", "fg.primary": "primary",
       "signal.ok": "ok", "signal.warn": "warn", "signal.danger": "danger", "signal.cipher": "cipher",
       "accent.text": "accentText"}
fail = 0
def check(name, cond, detail=""):
    global fail
    print(f"{name}: {'ok' if cond else 'FAIL ' + detail}")
    fail |= not cond

tokens = json.loads((ROOT / "themes/riven/tokens.json").read_text())["color"]
qml = (ROOT / "desktop/riven-shell/ui/Theme.qml").read_text()
props = dict(re.findall(r'readonly property color (\w+):\s*"(#[0-9A-Fa-f]{6})"', qml))
m = re.search(r'readonly property color accent:\s*Settings\.values\.accent \|\| "(#[0-9A-Fa-f]{6})"', qml)
props["accent"] = m.group(1) if m else None
MAP["accent"] = "accent"
# The default hue uses a fixed text color. Custom hues use a calculated lightness.
default_text = re.search(
    r'readonly property color accentText:\s*Qt\.colorEqual\(accent,\s*"(#[0-9A-Fa-f]{6})"\)\s*\?\s*"(#[0-9A-Fa-f]{6})"', qml)
if default_text and default_text[1].upper() == (props["accent"] or "").upper():
    props["accentText"] = default_text[2]
mismatch = [f"{t}={tokens.get(t)} vs {q}={props.get(q)}" for t, q in MAP.items() if (tokens.get(t) or "").upper() != (props.get(q) or "").upper()]
check("tokens_match_theme_qml", not mismatch, "; ".join(mismatch))
check("brand_values", tokens["bg.obsidian"].upper() == "#09090F" and tokens["bg.surface"].upper() == "#171722"
      and tokens["accent"].upper() == "#713BDE" and tokens["accent.text"].upper() == "#A879FF" and tokens["fg.primary"].upper() == "#E8E5F0")
check("palette_contrast", contrast(tokens["accent.text"], tokens["bg.surface"]) >= 4.5 and contrast(tokens["fg.primary"], tokens["bg.obsidian"]) >= 15
      and contrast("#FFFFFF", tokens["accent"]) >= 4.5)
print("PASS" if not fail else "FAIL")
sys.exit(1 if fail else 0)
