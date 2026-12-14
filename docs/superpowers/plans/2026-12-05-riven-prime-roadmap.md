# RIVEN Prime: from prototype to working OS (roadmap)

**Approved direction (owner, 2026-12-05):** concept **E · Prime** from
`riven-concepts/concepts/e-prime.html`. Everything the prototype shows must exist as working
software in the OS: real privacy protection, a real malware/crypto-miner/virus/rootkit scanner
that can quarantine and delete, a working Gaming Center, a browser that blocks ads on every site
including YouTube and Twitch, and the rest of the Centers. Expansion comes later.

This roadmap splits the work into **independent sub-projects**. Each gets its own detailed plan
(written when it starts) and ends with software that is built, packaged, installed in the ISO
and tested in the VM matrix. Plan 1 is written in full:
[`2026-12-05-riven-plan-01-foundation.md`](2026-12-05-riven-plan-01-foundation.md).

## Decisions taken in this roadmap (change any of them before its plan starts)

| # | Decision | Why |
|---|---|---|
| R1 | **The Prime desktop is built by evolving ORBIT Shell into RIVEN Shell** (Qt 6/QML on KWin), not by switching to Plasma's own shell. KDE apps and KDE settings stay. | The prototype *is* a custom shell (islands, Modes, chamfered launcher); ORBIT Shell already has the dock, launcher, quick settings, notification server and widgets in tested form. Plasma's shell would have to be bent into the same shape, with more work and less control. A Plasma session can still be added later. |
| R2 | **Clean rename ORBIT → RIVEN** without upgrade shims (`orbit-*` packages, `org.orbit.*` IDs, `-orbit<ABI>` kernels all become `riven`). | ORBIT's repository was never publicly hosted, so no installed system needs to upgrade across the rename. |
| R3 | **RIVEN Centers are separate apps** that share one QML module (`Riven.UI`) and one core library (`rivencore`), each with a **small privileged helper run through polkit** (the `orbit-recovery` pattern). `rivend` (one broker daemon) is postponed until two Centers need live privileged state. | Proven pattern already tested in ORBIT; each helper can be audited alone. |
| R4 | **Browser = Firefox ESR (Debian) with uBlock Origin installed and locked on by policy**, RIVEN-themed, plus system-wide DNS blocking for apps outside the browser. It keeps the name "Firefox" (Mozilla trademark); the launcher can label it "Web Browser". | uBlock Origin is the only blocker that keeps up with YouTube's ad changes (scriptlets, cosmetic filters). Debian ships it as `webext-ublock-origin-firefox` (1.67). A self-made browser would lose this race. |
| R5 | **Tor = official Tor Browser via `torbrowser-launcher`** + the `tor` daemon for per-app onion routing. Never a renamed Tor Browser. | Tor Project brand policy (research §6). |
| R6 | **Scanner = ClamAV engine + YARA rules + RIVEN detectors** (crypto-miner process/connection detector, rkhunter/chkrootkit for rootkits), with RIVEN's own quarantine store and delete. | Audited engines with daily signature updates; RIVEN adds what ClamAV misses (miners running in memory, stratum connections). |
| R7 | **Gaming Center reads the real libraries** of Steam (`libraryfolders.vdf`, `appmanifest_*.acf`), Heroic (JSON) and Lutris (SQLite) and launches through them; installs Steam (opt-in, proprietary), GameMode, MangoHud, Gamescope, Proton-GE. | Same as Bazzite/Nobara do; no second game store. |

## Honest limits (tell the owner, not hide)

- **YouTube ads:** uBlock Origin blocks them today; YouTube changes its delivery every few weeks and
  uBlock's filter lists catch up, usually within days. RIVEN keeps filter lists auto-updating.
  No blocker can promise 100% permanently.
- **Twitch ads** are stitched into the video stream on Twitch's servers. uBlock blocks most ad
  requests and banners; stitched mid-roll video ads can still appear. RIVEN can add a community
  filter list for it, but it remains cat-and-mouse.
- **Scanners** find known threats and suspicious behaviour, not every possible one. Real-time
  on-access scanning costs RAM/CPU; it is an option, scheduled + on-demand scans are the default.
- **Anti-cheat games** (some multiplayer titles) do not run on Linux at all unless the developer
  allowed it. Gaming Center will say so per game.

## Sub-projects (in order)

| Plan | Sub-project | Delivers (each built, in the ISO, VM-tested) | Depends on |
|---|---|---|---|
| **01** | **Foundation: RIVEN identity** | Clean rename, Midnight/Violet tokens, Fault mark in GRUB/Plymouth/SDDM/lock/shell, os-release, kernel `-riven<ABI>`, `Riven.UI`, build + VM tests green | n/a |
| 02 | **Browser + ad blocking** | Firefox ESR + uBlock Origin forced on (policy), RIVEN filter lists incl. YouTube/Twitch annoyances, HTTPS-only, RIVEN theme/start page; system DNS blocklist (systemd-resolved + blocklist updater); test: ad test page + filter assertions | 01 |
| 03 | **Security Center (scanner)** | `riven-security` app + `riven-scan` helper: quick/home/full scans with ClamAV + YARA + miner detector + rkhunter; quarantine/restore/delete; scheduled scan timer; freshclam updates; notifications; EICAR + fake-miner tests | 01 |
| 04 | **Privacy Center** | Firewall UI on nftables (profiles Home/Public/Strict, rules), OpenSnitch per-app network control, DNS-over-TLS picker, app permissions (Flatpak portals), mic/camera indicators, onion routing via `tor`, Tor Browser install, privacy report; tests for each rule writer | 01, 02 (DNS) |
| 05 | **Prime shell** | RIVEN Shell re-skinned and extended to the prototype: dock island + status island, Modes (Daily/Play/Secure/Create), chamfered 3-column launcher, notification sheet with calendar, customise panel, live wallpaper, boot/login/lock in Prime style | 01 |
| 06 | **Gaming Center** | Library from Steam/Heroic/Lutris, launch, Proton/GE-Proton manager, profiles (GameMode, MangoHud, Gamescope, FPS cap), controllers view, benchmark (MangoHud log), 32-bit graphics + Steam opt-in in the installer | 01, 05 (Play mode) |
| 07 | **AppHub + Update Center + Backup Center** | PackageKit + Flatpak store with RIVEN categories and toolkits, update UI wrapping apt/flatpak/fwupd with snapshot-before-update (existing snapper), backup UI (snapper + restic to USB/NAS) | 01 |
| 08 | **AI Studio** | Ollama packaged local-only (`OLLAMA_NO_CLOUD=1`), model library/pull/remove, chat UI, GPU/VRAM view, permission model (AI sees nothing unless shared), whisper.cpp dictation | 01 |
| 09 | **Command Center, NetScope, System Doctor, Driver Manager, VM Center, File Transfer, Migration** | One plan per pair as they start; each wraps real tools (ss/nethogs/tshark, journalctl/smartctl/dpkg, NVIDIA/Mesa packages, libvirt, LocalSend, read-only NTFS import) | 01, 03, 04 |

Each sub-project's done-criteria: unit tests pass in stage 45, the feature works in the
QEMU desktop test (new probe checks added to `tests/desktop`), the install test still passes,
CHECKLIST.md and the Privacy Charter updated. Nothing is called done without a test (ORBIT rule).

## Build and machine rules (from ORBIT experience)

One heavy build stage at a time (15 GB RAM); root stages via `wsl -u root`; long VM tests keep
the session active; close Minecraft/large apps before kernel builds.
