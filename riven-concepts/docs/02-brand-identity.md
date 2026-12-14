# 02 · RIVEN brand identity (exploration)

**Status: proposals for review. Nothing here is final until you pick a direction.**
All logo and wallpaper files are generated from one source,
`brand/tools/build-brand.mjs` (`node brand/tools/build-brand.mjs` rebuilds everything), so a chosen
direction can be refined by changing a few numbers.

## The idea behind the name

*Riven* means **split apart, torn open**. The identity uses that literally: a clean geometric
form with one deliberate break. In the primary mark the R is split by a single diagonal fault,
the way a security tool splits a problem open, or light breaks through a seam. It also carries
ORBIT forward: ORBIT's signature was a **cut corner** and a **ring broken at one point**. RIVEN
keeps both ideas (the chamfered corner and the deliberate break) in a sharper, angular form.

## Logo directions (6)

Files: `brand/logos/variations/riven-<id>-{violet,silver,black,icon}.svg`.

| # | Name | Construction | Best at | Used in concept |
|---|---|---|---|---|
| 1 | **Fault** *(primary candidate)* | Angular R (stem, chamfered bowl, parallel leg) cut by one diagonal fault; the lower half slides 2 units along it | Brand storytelling, boot splash, website, app icon | E · Prime |
| 2 | **Prompt** | Three separate primitives: stem, `>` chevron, blade. Read left-to-right it is `\|>`: a shell prompt *and* a play button | Terminal, gaming, developer contexts | C · Cipher |
| 3 | **Facet** | Hexagonal gem; the cuts that facet it draw the R | Premium consumer feel, app icon, installer | B · Lumen |
| 4 | **Vector** | One mitred monoline R, left open at the top-left corner (ORBIT's broken ring, reborn) | Hairline UI, status bars, documentation, monochrome | A · Sentinel |
| 5 | **Shard** | Forward-leaning (12°) shard with the R in negative space | Speed, launch screens, gaming | (gallery only) |
| 6 | **Gate** | ORBIT-style chamfered tile with the R carved out: the logo is its own app tile | Dock/launcher button, favicon | D · Forge |

### Primary set (built for Fault, repeatable for any chosen mark)

| Deliverable | File |
|---|---|
| Primary emblem | `brand/logos/riven-mark.svg` |
| Violet version (2-stop lavender→violet) | `brand/logos/riven-mark-violet.svg` |
| Monochrome white / black | `brand/logos/riven-mark-mono-white.svg`, `riven-mark-mono-black.svg` |
| Wordmark (custom letterforms, not a typed font) | `brand/logos/riven-wordmark.svg` (+ `-dark`) |
| Horizontal lockup | `brand/logos/riven-lockup-horizontal.svg` (+ `-light`) |
| Stacked lockup | `brand/logos/riven-lockup-stacked.svg` |
| App icon (96 px tile) | `brand/logos/riven-app-icon.svg` |
| Small icon (16 px) | `brand/logos/riven-app-icon-16.svg` |
| Terminal banner | `brand/logos/riven-terminal-banner.txt` |

**Wordmark.** `R I V E N` drawn on a 24-unit cap height with a 5-unit stroke. The R carries the same
chamfered bowl as the emblem; the wide tracking continues ORBIT's spaced wordmark. Never set in a
gradient, never in a typed font.

**Small sizes.** Fault has a dedicated small variant (`svgSmall`) with a wider slit so the fault
survives at 16–24 px. Facet uses a thicker cut at small sizes. Vector needs no variant.

**Clear space and minimum size.** Clear space = the stem width on every side. Minimum 16 px
(app icon variant). Do not rotate, outline, add shadows other than the documented glow, or put
the violet mark on violet backgrounds.

## Colour: MIDNIGHT / VIOLET

| Token | Hex | Role |
|---|---|---|
| Obsidian | `#09090F` | Desktop, login, boot, wallpaper base |
| Graphite | `#171722` | Windows, panels, menus |
| Royal Violet | `#713BDE` | Primary accent: active states, primary buttons, focus |
| Lavender | `#A879FF` | Secondary highlights, glows, **violet-coloured text and icons** |
| Silver | `#E8E5F0` | Text, icons |
| *Signals (kept from ORBIT)* | ok `#4FD1A1` · warn `#E6C26A` · danger `#FF6470` · info `#7AA7FF` | Status only, always with an icon or label |

**Measured contrast (WCAG):** Silver on Obsidian 15.98:1 · Silver on Graphite 14.29:1 ·
Lavender on Graphite 5.79:1 · white on Royal Violet 6.21:1 · **Royal Violet on Graphite only
2.86:1**.

That last number gives the one rule that matters: **Royal Violet is for fills** (buttons,
selection, active pills, with white text on top) and **Lavender (or the derived `accent-hi`) is for
violet text, icons and thin lines** on dark surfaces. The prototypes follow this: the engine
derives `--accent-hi` (28% toward white) for text/icon use and picks dark or light text on any
custom accent automatically, warning (without overriding) when a custom accent drops below 3:1.

**Custom accents.** Eight presets ship in every prototype (Royal Violet, Lavender, Iris, Glacier,
Jade, Ember, Rose, Silver) plus a free colour picker. Violet stays the RIVEN default.

**Proportion.** Roughly 85% neutrals (Obsidian/Graphite), 10% Silver text, ≤5% violet. If a
screenshot looks purple, there is too much violet.

## Typography

All faces are SIL OFL 1.1 and ship locally (`fonts/`). ORBIT's trio is the default and each concept
tests an alternative pairing:

| Role | Default (Prime) | Alternatives explored |
|---|---|---|
| Display | Space Grotesk | Instrument Serif (Lumen), Geist (Sentinel), JetBrains Mono (Cipher), Public Sans (Forge) |
| UI | Inter | Geist, JetBrains Mono, Public Sans |
| Mono | JetBrains Mono | Geist Mono, DM Mono, Fragment Mono |

## Wallpapers (6 + 1 live)

Files: `brand/wallpapers/riven-<id>.svg` (2560×1440 vector, scales to any screen; grain and blur are
SVG filters, so there's no banding).

| Id | Name | Character |
|---|---|---|
| `flow` | Riven Flow | Default. Two broad violet energy bands and one sharp lavender crest line; calm area left for the emblem |
| `fault` | Fault Line | A single luminous seam at the emblem's fault angle. The most "RIVEN" |
| `nocturne` | Nocturne | Near-black with two soft pools of light; calmest; OLED-friendly |
| `silk` | Silk | A sheet of fine threads folding through the frame |
| `prism` | Prism | Dark low-poly facets lit violet from one corner (Facet/Fault geometry at landscape scale) |
| `veil` | Veil | Soft curtains of light down the right side; good for login screens |
| `live` | Riven Flow (live) | Animated canvas version of Flow (concept E), pauses with "reduce motion" |

Rules: deep black dominates, one light source, no circuit boards, no random glowing lines, no
cyberpunk city imagery, and nothing behind where the emblem sits on the login screen.

## Signature motifs

- **The chamfer**: one cut corner (top-right) on primary surfaces: launcher, login card, dock island, app tiles.
- **The fault line**: a thin accent line used once per screen at most (focused window marker, launcher corner).
- **Modes** (Prime): Daily / Play / Secure / Create, ORBIT's "Environments" made visible.
- **Honest states**: simulated or unavailable things are labelled, never faked (ORBIT design principle 4).
