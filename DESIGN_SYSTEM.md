# RIVEN Design System

**Identity in one line:** a black-glass instrument built by people who know more than
they're saying. About 70% underground collective, 30% premium hardware.

The source of truth for values is `themes/<theme>/tokens.json`. This document explains them.
Every surface (GRUB, boot, login, shell, apps, terminal) renders from the same tokens.

## 1. Principles

1. **Quiet by default, deep on inspection.** The default desktop is calm and minimal. The
   underground layer (glyphs, scan ticks, hidden interactions) shows up on hover, focus, idle
   and in the terminal. It never shows up in the way of work.
2. **Monochrome first, one accent.** Pure black, graphite, silver and white. A single
   user-chosen accent carries state (focus, selection, progress). Colour never carries
   meaning alone; shape or text always accompanies it.
3. **Motion explains, never decorates.** Every animation shows where something came from or
   went. Anything over 300 ms must be skippable. Performance mode and "reduce motion" are
   honoured everywhere.
4. **Instrument, not toy.** Live numbers, precise alignment, tabular figures, honest states.
   No fake progress bars, no fake activity.
5. **Familiar affordances.** Close, minimise, drag, right-click and Ctrl+C do what people
   expect. Originality lives in form and feel, not in moving the controls.

## 2. Brand marks

| Asset | File | Notes |
|---|---|---|
| Mark | `assets/branding/riven-mark.svg` | The Leviathan (owner's pick, 2026-12-08): a horned sea serpent coiled into an S, spines out, jaws open; one evenodd path, Royal Violet (Lavender on dark at small sizes). `riven-mark-small.svg` is the thicker 16–24 px variant. |
| Wordmark | `R I V E N`, display face, tracking +400 | All caps, wide tracking. Never with a gradient fill. |
| ASCII banner | `assets/branding/ascii/riven-banner.txt` | Terminal, boot and MOTD use. |
| Glyph set | `◯ ◜ ◝ ◞ ◟ · ◦ ● › ─` | The ring-trace frames are RIVEN's loading motif across text UIs. |

Clear space around the mark is at least the core's diameter. Minimum size is 16 px. At 16 px
the scan tick is dropped.

## 3. Colour

### Base palette: "Midnight / Violet" (default)

| Token | Hex | Use |
|---|---|---|
| `bg.obsidian` | `#09090F` | desktop, boot, login, terminal background |
| `bg.surface` | `#171722` | windows, panels (Graphite) |
| `bg.raised` | `#1F1F2C` | menus, popovers, cards |
| `bg.raised2` | `#282838` | hover, nested cards |
| `line.graphite` | `#2E2D40` | borders, dividers |
| `fg.muted` | `#8C89A0` | secondary text (≥4.5:1 on every background) |
| `fg.silver` | `#B4B1C4` | body text |
| `fg.primary` | `#E8E5F0` | headings, primary text (Silver) |
| `accent` | user-defined (default Royal Violet `#713BDE`) | **fills only**: buttons, selection, active pills, progress |
| `accent.text` | `#A879FF` (Lavender) | violet text, icons, focus rings, thin lines (5.8:1 on surface) |
| `fg.on-accent` | `#FFFFFF` | text on Royal Violet (6.2:1) |
| `signal.ok` | `#4FD1A1` | success |
| `signal.warn` | `#E6C26A` | warnings |
| `signal.danger` | `#FF6470` | destructive actions, errors |
| `signal.info` | `#7AA7FF` | information |
| `signal.cipher` | `#A879FF` | the underground layer: Easter eggs, secret states |

Royal Violet on Graphite is only 2.86:1, so it is never used for text or thin lines.

**Custom accent.** Any colour is accepted. RIVEN derives `accent.hover`, `accent.pressed`
and `accent.on` (text on accent) automatically. If the accent falls below 3:1 against
`bg.surface`, RIVEN warns and offers the nearest compliant lightness. It does not silently
change the user's colour.

### Theme family

| Theme | Character | Delta from Midnight / Violet |
|---|---|---|
| **Midnight / Violet** | default; obsidian, graphite, violet fills | — |
| **Void** | the original look: pure black, neutral accent | `bg.obsidian #000000`, accent `#E8E8E8` |
| **Eclipse** | black with a warm corona | accent `#F4B860`, glow on focus |
| **Nebula** | deep violet-black | `bg.void #07040D`, accent `#B69CFF` |
| **Aurora** | black with cold green-cyan light | accent `#5CF2C4`, subtle animated wallpaper gradient |
| **Monochrome** | strict greyscale, no signal hues | signals become shapes and labels only |
| **Cyber** | the underground turned up | accent `#39FF88`, scanline overlay, glitch transitions on |
| **Minimal** | lightest effects, flat | blur and glow off, motion `fast`, for low-end hardware |
| **Paper** (light) | for daylight and accessibility | inverted neutrals, same accent rules |

Themes are token files that can be exported and imported (`.riventheme` = zip of
`tokens.json` + wallpaper + optional sounds). Shared themes cannot contain code.

## 4. Typography

All fonts are SIL OFL licensed and shipped in the base image.

| Role | Face | Notes |
|---|---|---|
| Display / wordmark | **Space Grotesk** | headings ≥ 20 px, uppercase labels with wide tracking |
| UI / body | **Inter** | `tnum` (tabular numbers) on for all live metrics |
| Mono / terminal | **JetBrains Mono** | ligatures off by default in the terminal |

Scale (px, 1.25 ratio): 11 · 12 · 14 (base) · 17 · 20 · 25 · 32 · 40. Line height is 1.45 for
body text and 1.15 for display. A bespoke RIVEN face is a long-term goal; until then the
system's identity comes from tracking, casing and the glyph set, not from a custom font.

## 5. Space, shape, elevation

- **Grid:** 4 px base. Spacing tokens: 4, 8, 12, 16, 24, 32, 48.
- **Radius:** 6 px for controls, 10 px for windows and cards, 999 for pills. The RIVEN
  signature is one **cut corner** (top-right, 8 px chamfer) on primary panels and the
  launcher, echoing the gap in the ring.
- **Elevation** = blur + border + shadow, never shadow alone:
  - `e1` panels: 24 px backdrop blur, 1 px `line.graphite`, shadow `0 8 24 #000 / 50%`
  - `e2` popovers: 32 px blur, shadow `0 12 40 #000 / 60%`
  - `e3` launcher and app hub: 48 px blur, darkened backdrop 40%
- **Glass:** surfaces at 72% opacity over blur. Performance mode replaces blur with solid
  `bg.raised`.

## 6. Motion

| Token | Duration | Easing | Use |
|---|---|---|---|
| `instant` | 0 ms | — | performance mode / reduce motion |
| `fast` | 90 ms | `cubic-bezier(0.2, 0, 0, 1)` | hover, press |
| `base` | 160 ms | `cubic-bezier(0.2, 0, 0, 1)` | menus, toggles |
| `riven` | 240 ms | `cubic-bezier(0.16, 1, 0.3, 1)` ("riven-out") | window open/close, launcher |
| `slow` | 400 ms | `cubic-bezier(0.65, 0, 0.35, 1)` | workspace transitions |
| `cinematic` | 1200 ms | custom per sequence | boot and login only, always skippable |

**Signature motions:**
- *Ring trace:* loading indicators draw an arc that closes into the ring (`◜◝◞◟◯`).
- *Decrypt reveal:* in the underground layer, text resolves from glyph noise to final
  characters over ≤ 240 ms. Used sparingly: login greeting, notification titles in the Cyber
  theme, Easter eggs.
- *Window open:* scale 0.96→1, opacity 0→1, blur fades in last, all within the `riven` timing.

Every effect has its own switch in Control Center → Appearance → Effects. **Performance
mode** sets motion to `instant`, disables blur, shadows and wallpaper animation, and keeps
fades of 90 ms or less.

## 7. Sound

Short, dry, synthetic, mixed to −18 LUFS and never louder than the system notification
level. Planned set: `boot`, `login`, `notify`, `notify-critical`, `error`, `device-in`,
`device-out`, `screenshot`, `cipher` (the Easter-egg sound). All are original recordings or
syntheses, shipped as OGG Opus, and can be muted per category.

## 8. Iconography

24 px grid, 1.75 px stroke, square caps, monochrome, `currentColor`. Each app icon is a
**glyph on a black chamfered tile**, with the cut corner at the top-right. Third-party app
icons keep their own artwork but are placed on the same tile so the dock stays coherent
(optional, on by default).

## 9. The underground layer (Easter eggs and cryptic details)

Rules: never blocks a task, never fakes system activity, always discoverable and can be
switched off (`Appearance → Personality → Cryptic details`).

Planned examples:
- The scan tick under the logo blinks once when the system has been up for exactly 1,337
  minutes.
- Typing `riven --whoami` in RIVEN Terminal answers with a short decrypt-reveal message.
- Konami-style sequence in the app hub switches temporarily to the Cyber theme.
- Boot style "cinematic" hides the build's codename in the ring-trace frames.

## 10. Accessibility

Text contrast ≥ 4.5:1 (body) and ≥ 3:1 (large text and UI components) in every shipped
theme, checked by `tests/design/contrast_lint.py`. The system "reduce motion" setting
forces the `instant` motion tokens. Every animation and sound has an off switch. Everything
is keyboard navigable, with focus visible as the accent ring plus 2 px offset.
