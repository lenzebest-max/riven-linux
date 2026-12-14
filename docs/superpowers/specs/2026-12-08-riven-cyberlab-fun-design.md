# RIVEN dev5 "Cyber Lab" — design (2026-12-08)

Len: "idc do everything" (no questions). Every decision below is the lead's call, recorded so Len can overrule it.

## Why
RIVEN is for other people and should feel premium. Agreed next items (continueriven.md §5): Cyber Lab
("way more hacking/cybersecurity", Kali-style categories, guided practice with safe local targets, legal notice),
then fun add-ons, plus the small open items.

## A. Cyber Lab
**Approach picked:** a standalone RIVEN app (`riven-cyberlab`, like Clock/Music) on top of a Python engine
(`riven-lab`), reusing `riven-tools` + `toolkit.json` for installs. Rejected: a Control Center page only (too
cramped for lessons); containerised vulnerable apps (Juice Shop/DVWA via podman: needs internet + big downloads,
podman isn't in the image). Built-in targets are small Python services the engine starts as the user, bound to
127.0.0.1 only, stopped automatically after 2 h.

- **Legal notice** on first launch; must be accepted (`riven-lab accept`) before missions start.
- **Tools tab:** Kali-style categories (Information gathering, Vulnerability analysis, Web applications, Password
  attacks, Wireless, Sniffing & spoofing, Exploitation & infrastructure, Reverse engineering, Forensics,
  System audit & hardening, Reporting). `toolkit.json` groups gain a `category` field and more verified Debian 13
  packages. Install/Open goes through the existing `riven-tools` (allowlist kept).
- **Missions tab:** ~12 beginner→advanced missions, each: story, steps (with copyable commands), hints, a target,
  a flag `RIVEN{...}` checked against a SHA-256 in the catalog. Progress in `~/.local/share/riven/cyberlab/`.
- **Cheat sheets tab:** short per-tool command cards.
- Entry points: app menu + search ("Cyber Lab"), Control Center Security toolkit page hero button, the
  "Cybersecurity" environment pins it.
- Non-goals: anything that touches other machines or networks; wireless missions that need real radio
  hardware (offline capture files only); Metasploit/Burp (not in Debian).
- Anti-goals: a target reachable from the network; a flag readable by `cat` from the catalog.

### Engine contract (`/usr/lib/riven/riven-lab`, python3, stdlib only)
```
riven-lab list --json      -> {"accepted":bool,"categories":[{id,name,desc}],
                               "missions":[{id,title,category,level:1-3,summary,story,tools:[pkg],
                                 steps:[{text,cmd?}],hints:[str],targets:[{host,port,what}],
                                 done:bool,running:bool,workdir:str}],"doneCount":int,"total":int}
riven-lab accept           -> records the legal notice acceptance
riven-lab start ID --json  -> {"type":"started","mission":ID,"workdir":path,"targets":[{host,port,what}]}
                              or {"type":"error","message":...}
riven-lab stop [ID]        -> stops one/all mission targets
riven-lab check ID ANSWER --json -> {"ok":bool,"message":str}
riven-lab reset ID
riven-lab serve ID         -> (internal) runs the target in the foreground; started via
                              systemd-run --user --unit=riven-lab-ID -p RuntimeMaxSec=2h
riven-lab selftest         -> starts every target, solves it with stdlib code, prints LAB-OK
```
Catalog: `/usr/share/riven/cyberlab/missions.json` (override with `RIVEN_LAB_CATALOG`, data dir with
`RIVEN_LAB_HOME` for tests). Ports 47100–47199 on 127.0.0.1.

## B. Fun add-ons
**Approach picked:** proven apps presented as RIVEN apps (Len's approach B) + two small shell touches.
1. **Classic games** — KDE games wrapped as Windows-familiar names (Solitaire=KPat, Minesweeper=KMines,
   Mahjong=KMahjongg, Sudoku=KSudoku, Reversi=KReversi, Breakout=KBreakOut, Blocks=KBlocks, Snake=KSnakeDuel,
   Chess=Knights if in Debian 13). Preinstalled, RIVEN icons, a "Classic games" row in Gaming Center.
2. **Leviathan buddy** — opt-in add-on (off by default): the Leviathan swims along the screen bottom above the
   dock about every 10 min for ~8 s; click it for a ripple + bubbles. Never during fullscreen/game mode or with
   reduced motion.
3. **Konami code** — ↑↑↓↓←→←→BA while the launcher is open plays a Leviathan splash effect.

## C. Small items (lead's calls)
- GTK accent follows the user's accent (`settings.cpp`).
- Old Fault brand generators can't overwrite the Leviathan (guard + note).
- HTML preview gets the Leviathan + RIVEN app names.
- LibreWolf: resistFingerprinting off, fingerprintingProtection on (keeps protection, removes the 60 Hz cap
  on Len's 84 Hz screen).
- Keep "Neon Terminal" in the menu. systemd-oomd: not added (could end games under memory pressure).

## Checks (Len: little testing)
Each agent: edits + at most one check. Lead: one all-smoke, pytest, one build, short VM check, stick.
