# RIVEN Linux · Phase 1 concept review

Design exploration for turning ORBIT Linux into **RIVEN Linux**. This folder is self-contained:
nothing outside it was changed, and the prototypes never touch the computer they run on.

## Open it

Double-click **`index.html`** (or drag it into Chrome, Edge or Firefox). It works offline from
the file system; no server or internet needed.

From there:
- **Open prototype ↗** launches a concept in its own tab: boot splash → login (any password, or
  just Enter) → desktop.
- **Skip to desktop** goes straight to the desktop.
- **Compare** loads two concepts side by side, already signed in.
- Score each concept with stars, add notes, and "Copy my scores & notes" to send them back.

Every prototype also takes URL options: `?skip`, `?login`, `?open=gaming,terminal`,
`?ui=launcher|quick|notifications|customize` (Forge also has `?ui=edit`).

## What's here

| Path | Contents |
|---|---|
| `index.html` | The concept gallery and comparison page |
| `concepts/a-sentinel.html` … `e-prime.html` | The five interactive prototypes (each with its own folder of CSS/JS) |
| `shared/` | The engine every prototype shares: window manager, simulated file system and system data, terminal, 21 apps. `CONCEPT_GUIDE.md` documents it |
| `brand/logos/` | Primary RIVEN set (emblem, wordmark, lockups, mono, violet, app icons) + `variations/` (6 directions × 4 versions) |
| `brand/wallpapers/` | 6 original vector wallpapers (2560×1440) |
| `brand/palette/` | Palette as JSON + CSS tokens + a KDE colour-scheme draft |
| `brand/tools/build-brand.mjs` | Legacy round-1 (Fault) generator; writes only into `brand/legacy-fault/`. The real logo (Leviathan) comes from `brand/tools/leviathan/` |
| `docs/01-existing-os-assessment.md` | Inventory of ORBIT Linux as it is today |
| `docs/02-brand-identity.md` | Logo rationale, palette and contrast rules, typography, wallpapers |
| `docs/03-concepts-and-recommendation.md` | How the concepts differ and which is strongest |
| `docs/04-design-research.md` | Research on Plasma, Hyprland, terminals, gaming, privacy, AI, icons, licensing |
| `fonts/` | Bundled OFL fonts (see `FONTS.md`) |
| `previews/` | Screenshots used by the gallery |

## Honest prototype rules

Window management, theme/accent/wallpaper changes, the in-page file system, the terminal's
file commands, notifications and settings really work inside the page. Anything that would
install software, scan, update, connect to a network or change hardware is a demonstration,
labelled **Simulated**. Game titles, devices and network data are invented demo content.
Real software (Steam, Wireshark, Ollama, …) is named but never shown with its logo.
