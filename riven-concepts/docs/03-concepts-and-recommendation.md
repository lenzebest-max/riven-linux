# 03 · The five concepts and a recommendation

All five run on the same engine (`shared/`): the same 21 apps, simulated system data, file
system, terminal and window manager. So the differences you see are purely identity and
interaction design. Open them from `index.html`.

## At a glance

| | A · Sentinel | B · Lumen | C · Cipher | D · Forge | E · Prime |
|---|---|---|---|---|---|
| Brief direction | Minimalist cybersecurity workstation | Premium futuristic daily driver | Dark hacker-inspired workstation | Highly customizable power-user desktop | Original RIVEN identity (premium + security + gaming) |
| Logo used | Vector | Facet | Prompt | Gate | Fault |
| Type | Geist + Geist Mono | Inter + Instrument Serif | JetBrains Mono everywhere | Public Sans + DM Mono | Space Grotesk + Inter + JetBrains Mono |
| Default wallpaper | Fault Line | Veil/Silk | Fault Line | Prism | Riven Flow (live) |
| Panel | 30px top bar + 52px left rail | Top-centre pill + glass dock | Waybar-style module bar | Full-width editable panel, any edge | Two floating islands (dock + status) |
| Launcher | Command palette | Full-screen Home with glance cards | rofi-style fuzzy finder, 4 modes | Kickoff-style menu | Chamfered 3-column launcher |
| Notifications | Security event log with severity | Drop from the pill; Lumen Center | mako popups + swaync-style centre | Plasma-style bell popup | Side sheet with calendar |
| Windows | Sharp, hairline, compact | 18px glass, controls left | Tiled by default, gradient focus border | Theme-controlled radius/titlebar | Floating, snap zones, focus marker |
| Customization | Bar/rail sides, strip, meters, density | Personalize sheet with live preview | Config panel that writes a config preview | Theme Forge (5 looks), widget Edit mode, panel editor | Customise panel: dock side/style, widgets, cut corners |
| Signature | Posture strip (NOMINAL/DEGRADED/EXPOSED) | Lumen pill → Lumen Center | Keyboard-first tiling + config preview | Widgets you build + one-click looks | Modes: Daily / Play / Secure / Create |
| Maps to | Plasma with custom panels (or Hyprland) | Plasma + new plasmoids | Hyprland + Quickshell/Waybar | Stock Plasma features + RIVEN theme | Plasma + RIVEN Shell (today's ORBIT Shell) |
| Real-OS build effort | Medium | High | Medium (mostly config) | Low | Medium |
| Main risk | Cold for everyday use | Closest to mainstream OS looks | Intimidating to newcomers | Least distinctive at first glance | Needs discipline to stay restrained |

## How each one feels

**A · Sentinel.** The calmest and most exact. Security state is never more than a glance away: the
posture strip shows an overall NOMINAL / DEGRADED / EXPOSED state, and switching the firewall
off turns the bar edge red and logs a critical event. Excellent for analysts; less warm for
gaming or media.

**B · Lumen.** The most beautiful first impression and the easiest for non-technical users. The
serif greeting and glass make it feel premium, and the pill-to-Lumen-Center animation is a strong
signature. It is also the direction that drifts closest to familiar consumer OS aesthetics, and it
would need the most new code in a real Plasma build.

**C · Cipher.** The best Hyprland session by far: dense, fast, keyboard-first, with live tiling,
gradient focus borders and a config panel that teaches the config format. It is the right look
for RIVEN's optional Hyprland session, but too demanding to be the default.

**D · Forge.** The most practical. Everything it does (panel on any edge, widgets, global themes,
pager) is something KDE Plasma already supports, so it is the cheapest to make real. The trade-off:
at first glance it reads as "a nicely themed Plasma" rather than a new identity.

**E · Prime.** The only direction that holds all five brief pillars at once: a distinctive
identity (Fault mark, chamfer, floating islands, live wallpaper), an everyday desktop that looks
premium, security/privacy status on the desktop, a gaming posture through Modes (Play turns on game mode
and holds alerts), and power-user options (tiling, left dock, full-width bar). Modes are ORBIT's
existing "Environments" made visible, so it is also the most continuous with the OS that exists.

## Recommendation

**Choose E · Prime as the RIVEN default, and take one idea from each of the others:**

1. **Sentinel → Prime:** the posture strip as an optional module in Prime's status island
   ("Security status always visible"), and its event-log style for the Security Center history.
2. **Cipher → the Hyprland session:** Cipher becomes the look of RIVEN's Hyprland session, with the
   same palette and marks, so both sessions are recognisably RIVEN.
3. **Forge → Prime's customization:** the widget Edit mode, the panel-on-any-edge editor and one-click
   "looks". Plasma provides most of this natively, which makes it cheap to ship.
4. **Lumen → first-run and couch mode:** the Home/glance-card layout for the Welcome app and a
   controller-friendly gaming home screen.
5. **Logo:** **Fault** as the primary emblem; **Gate** as the app-tile/favicon form; **Prompt** for the
   terminal banner and gaming contexts. Retire Shard and Facet unless you prefer them.

This is a recommendation for discussion. Nothing in the OS changes until you approve a
direction. After that, the next step is the implementation plan, which must first settle the
**Plasma vs RIVEN Shell** question raised in `01-existing-os-assessment.md`.

## Known limits of the prototypes

- Built and checked at 1600×900 in Chrome (headless). They work in Edge and Firefox, but small
  differences are possible. They're designed for desktop screens, not phones.
- Shortcuts use **Alt** because the Windows key belongs to Windows. In a normal browser tab, a few
  Alt combinations (notably Alt+Space, and in Cipher Alt+D/Alt+F) can be caught by Windows or the
  browser. Every action also has a clickable button; full screen (F11) helps.
- All system activity (installs, scans, updates, network, VMs, AI replies, games) is simulated and
  labelled. Theme, wallpaper, windows, settings, the in-page file system, the terminal's file
  commands and notifications really work inside the page; settings are remembered per concept in
  the browser (Settings → About → "Reset this concept's settings").
