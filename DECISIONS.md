# ORBIT Linux — Decision Record

Each decision lists the alternatives considered, the choice and why. **Status** is one of
`DECIDED`, `PROVISIONAL` (chosen, to be validated by a spike before it becomes load-bearing)
or `OPEN` (needs research or an owner decision). Superseded decisions stay here, marked as such.

---

## D-001 Build host: WSL2 on the development PC — DECIDED (2026-10-29)

**Context.** The development machine runs Windows 11 (Ryzen 5 7500X3D, 6C/12T, 15 GiB RAM,
1.1 TB free on C:). WSL2 with Kali Linux 2026.3 is installed (1 TB ext4 VHD, ~7.5 GiB RAM).

| Option | Verdict |
|---|---|
| **WSL2 (Kali)** | Chosen. Already installed, native Linux kernel and toolchain, no partitioning. |
| Hyper-V / VirtualBox build VM | Workable, but adds a second OS to maintain for no gain. |
| Dual-boot native Linux | Rejected for now: requires repartitioning the user's Windows disk. |

**Rules that follow from this:**
- WSL2 is only the **build host**. ORBIT itself is a standalone distribution that boots from
  ISO/USB/disk on real hardware with no Windows or WSL involvement.
- The git repository lives on the Windows side (`C:\Users\Example\Desktop\Orbit linux`) so it is
  visible to Windows tools. All compilation happens in `$ORBIT_WORK` (default `~/orbit-work`)
  on WSL's ext4. `build/lib/common.sh` refuses to build on `/mnt/*`: DrvFs is
  case-insensitive, drops Unix permissions and is far slower.
- No disk/partition operations on the host machine, ever. Installer testing happens only on
  QEMU virtual disks.

**Known limitation.** `/dev/kvm` is not exposed in this WSL instance, so QEMU tests run under
TCG emulation (correct but slow). Enabling nested virtualisation is documented in
[docs/dev-environment.md](docs/dev-environment.md). It needs `wsl --shutdown`, so it is left
for the owner to apply.

---

## D-002 Reach a bootable image in two steps — DECIDED

A full LFS build is a multi-hour bootstrap before anything can boot. To de-risk the boot
chain early, Phase 1 is split:

- **Phase 1a: Stage-0 smoke image.** The ORBIT kernel built from source, plus a static BusyBox
  initramfs with an ORBIT init that runs self-tests, packed into a hybrid BIOS+UEFI ISO, plus
  automated QEMU boot tests. This proves the kernel config, GRUB and ISO pipeline, boot-style
  plumbing and test harness.
- **Phase 1b: LFS base.** Cross-toolchain → temporary tools → chroot → final system with
  systemd, replacing BusyBox entirely. The smoke image stays as a fast kernel regression test.

BusyBox is **scaffolding** and will not ship in ORBIT releases.

---

## D-003 Base system: LFS 13.1 (systemd) + BLFS — SUPERSEDED for the desktop by D-015 (2026-11-01)

Pinned to LFS book **13.1-systemd** (current stable as of 2026-10-29). The LFS build will run
inside an unprivileged-as-possible build root on the WSL host, scripted under
`base-system/lfs/`. Every package recipe will also become a native package (see D-007), so the
base is reproducible and updatable rather than a one-off hand build.

### D-003a 32-bit / multilib — DECIDED: native multilib (owner approved 2026-10-29)

Steam and parts of Proton/Wine still need 32-bit userspace libraries.

| Option | Pros | Cons |
|---|---|---|
| **Native multilib (`/usr/lib32`)**, following the community "Multilib LFS" approach | Native Steam, Wine, 32-bit Vulkan/Mesa drivers; best gaming compatibility | Roughly doubles the toolchain and graphics-stack build effort |
| Flatpak Steam (`com.valvesoftware.Steam`) only | Valve/Flathub maintain the 32-bit runtime | Sandbox friction with game libraries on other drives and with Windows partitions |
| Wine "new WoW64" only | No 32-bit Unix libs for Wine itself | Does not cover the Steam client or 32-bit native Linux games |

**Decision:** glibc, gcc runtime libraries and (later) the graphics stack are built multilib
(`m64` + `m32`, 32-bit libraries in `/usr/lib32`) from the very first toolchain pass, because
retrofitting multilib later means rebuilding the toolchain. Flatpak Steam stays available as an
alternative. x32 ABI is not built.

---

## D-004 Kernel: 6.18 LTS — DECIDED

`6.18.59` (longterm). Alternatives: 7.2.x stable (newest hardware enablement, but a new series
every ~9 weeks) and 6.12 LTS (older). LTS gives a stable base. Gaming-relevant features are
present in 6.18: `NTSYNC` for Wine/Proton, `PREEMPT_DYNAMIC`, current amdgpu/i915/xe.
A future `linux-orbit-latest` package can track stable for very new hardware.

Configuration is a **fragment** (`kernel/config/orbit-x86_64.fragment`) merged onto upstream
`x86_64_defconfig`. Every requested value is verified after merge, and the build fails if
Kconfig dropped one.

---

## D-005 Init and core services: systemd, PipeWire, NetworkManager — DECIDED

Required by the specification and the right call: systemd's unit model, logind (seat and
session management for Wayland), journald, systemd-boot and UKI support, homed/cryptsetup
integration and sandboxing directives are all used by later phases.

---

## D-006 Bootloader: GRUB 2 for ISO and installs — DECIDED; Secure Boot — OPEN

GRUB builds one hybrid ISO that boots on BIOS and UEFI (`grub-mkrescue` + xorriso) and is
the most tolerant of odd firmware. systemd-boot with Unified Kernel Images is cleaner on
UEFI-only machines and will be re-evaluated for installed systems in Phase 9.

**Secure Boot** on stock PCs needs a Microsoft-signed `shim`, which requires passing the shim
review process as a distribution (organisational, not just technical). Interim plan: support
user-owned keys (`sbctl`-style key enrolment) and MOK-signed kernels. Never ask users to
disable Secure Boot silently.

---

## D-007 Package management: pacman/libalpm (native) + Flatpak (apps) — SUPERSEDED by D-015 (apt + Flatpak)

| Option | Assessment |
|---|---|
| **pacman / makepkg** | Small, fast, standalone (builds with meson against LFS), recipes are plain shell (`PKGBUILD`), GPG-signed packages and repo databases, mature hooks system. |
| dpkg / apt | Mature but heavy, coupled to Debian policy and tooling. |
| rpm / dnf | Mature, heavy dependency chain (libsolv, Python, ...). |
| xbps (Void) | Excellent and small; smaller ecosystem and tooling around it. |
| Custom | Rejected: reinventing a mature component. |

ORBIT recipes live in `packages/`. The ORBIT Store fronts native packages, Flatpak and
AppImage. Every listing shows its **source** (ORBIT repo / Flathub / file) and its permissions.
Validation spike: build pacman inside the LFS root in Phase 1b.

---

## D-008 Default filesystem vs rollback — DECIDED 2026-11-01: Btrfs (owner chose option 2; see D-021)

The specification asks for **ext4 by default** and also for **snapshots, restore points and
rollback**. ext4 has no snapshots, so on ext4 rollback is limited to reinstalling cached older
package versions. That is not a true restore point.

Options:
1. ext4 default; rollback = package-cache downgrade only (honestly labelled as such).
2. **Btrfs default** with automatic pre-update snapshots and a boot-menu "restore" entry;
   ext4 offered as the simple alternative.
3. ext4 default plus an image-based A/B root for the OS (atomic, but a big architectural shift).

Recommendation: option 2. The owner will be asked before the installer and update work
(Phase 4) depends on it.

---

## D-009 Compositor: Wayfire (wlroots) — SUPERSEDED by D-016 (KWin)

The first desktop uses a proven compositor; ORBIT builds the shell around it.

| Compositor | Floating-first | Effects (blur, animations, shadows) | Extensibility | Notes |
|---|---|---|---|---|
| **Wayfire** | Yes | blur, animate, wobbly, cube, expo, scale | C++ plugins, IPC | Snapping (grid) and auto-tiling (simple-tile) plugins match the spec closely |
| Hyprland | No, tiling-first | Excellent | C++ plugins (unstable ABI), IPC | Floating-by-default fights its design |
| KWin | Yes | Excellent | Effects and scripting | Pulls in large parts of KDE Frameworks |
| labwc | Yes | Minimal | Limited | Too plain for ORBIT's identity |
| niri / cosmic-comp | Scrolling / tiling | Good | Limited | Different window model |

Validation spike at the start of Phase 2: build Wayfire and measure idle CPU, frame pacing and
plugin API fit. If Wayfire's wlroots tracking lags too far, fall back to KWin.

---

## D-010 Shell and app toolkit: Qt 6 / Qt Quick (QML) — PROVISIONAL

Qt Quick has a GPU scene graph, first-class animation, shader effects (blur, glow) and
`LayerShellQt` for Wayland layer surfaces (panels, dock, launcher, notifications). One toolkit
for shell and apps keeps the design system consistent. Quickshell (a QML shell toolkit) is a
candidate runtime for the shell. Rejected: GTK4 (its styling assumptions are tied to GNOME and
libadwaita), Electron/web (bloat, against the zero-bloat principle), iced/Rust GUI (not yet
mature enough for a full desktop).

## D-011 Language for privileged services: Rust — PROVISIONAL

ORBIT daemons that run as root or handle untrusted input (update agent, privacy monitor,
migration engine, AI permission broker) will be written in Rust for memory safety. Build
tooling stays in Bash/Python. UI stays in QML/C++.

## D-012 Local malware scanning: ClamAV engine + ORBIT policy layer — PROVISIONAL

ClamAV scans locally. ORBIT adds the UI, quarantine, strictness policy and history.
Definition updates (`freshclam`) download signatures from ClamAV's CDN, a third-party
connection that is disclosed in the Privacy Charter. Files are never uploaded.

## D-013 AI runtime: local-first, broker-mediated — PROVISIONAL (Phase 8)

A local inference server (llama.cpp-compatible API) is the default backend. Cloud providers
are opt-in, per provider. All AI tools go through an ORBIT permission broker: no direct root,
every action logged, and destructive commands shown to the user before they run.

## D-014 Browser simulator: real VM over noVNC, localhost only — DECIDED (2026-10-29)

The owner asked to see ORBIT on a localhost web page. Options:

| Option | Verdict |
|---|---|
| **QEMU VM + VNC over websocket + noVNC page** | Chosen. Shows the real ISO booting, with live keyboard input. Nothing is simulated. |
| HTML/JS mock-up of the desktop | Rejected. It would be decorative, fake functionality (development rule 9). |
| v86 / in-browser x86 emulator | Possible later for a hosted demo. Slow, and it needs a 32-bit-friendly image. |

The simulator (`sim/`) is a development tool and never ships in the OS. It listens on
127.0.0.1 only. QEMU's built-in websocket VNC means no websockify dependency, and noVNC
1.7.0 is pinned by sha256. State-changing API calls require a custom header (CSRF guard).
It makes no external requests, in line with the Privacy Charter.

---

## D-015 Desktop userspace from Debian 13 binary packages — DECIDED (2026-11-01); supersedes D-003 and D-007 for the desktop track

**Context.** The 2026-11-01 master directive makes a bootable *graphical* desktop the
immediate objective and says to integrate mature components instead of rebuilding them.
Under D-003 the desktop would sit on top of LFS + BLFS: the cross toolchain, then Mesa,
LLVM, Qt 6, KDE Frameworks, a compositor, PipeWire, NetworkManager, Firefox, Wine and
32-bit libraries for Steam, all compiled from source and then kept patched for security
by ORBIT alone. That is weeks of build work before a first desktop, and permanent
maintenance work for a small team.

| Option | Verdict |
|---|---|
| LFS/BLFS from source (D-003) | Too slow to reach a desktop; ORBIT would own every CVE in ~1,000 packages. Parked, not deleted (`base-system/lfs`, stage 40). |
| **Debian 13 "trixie" packages via mmdebstrap** | Chosen. Signed archive, security support, every needed component packaged (KWin 6.3, Qt 6.8, SDDM, Plymouth, PipeWire 1.4, Mesa, Firefox ESR, Wine 10, Steam, ClamAV, Calamares), i386 multiarch for Steam/Wine. |
| Arch (pacman, D-007) | Rolling release: no stable base to test against. Not available on the build host without extra tooling. |
| Fedora/openSUSE base | Fine bases, but RPM tooling is absent on the Debian-family host. |

**Consequences.** ORBIT's own kernel, shell, apps, themes, branding, build pipeline and
tests are ORBIT's; the base OS is Debian packages. `/etc/os-release` says `ID=orbit
ID_LIKE=debian`. Updates use apt; the ORBIT Store fronts apt + Flatpak + AppImage
(pacman is dropped). Multilib (D-003a) becomes Debian multiarch (`i386` is registered
in the image). Every image build records its exact package list in `out/orbit-desktop.packages`.
**Gap:** sources are fetched from the live mirror, so two builds on different days can
differ; pinning to snapshot.debian.org is the reproducibility follow-up.

## D-016 Compositor: KWin (Wayland) — DECIDED (2026-11-01); supersedes D-009

Wayfire was the provisional choice. KWin wins on what the directive requires at once:
blur, shadows, rounded decorations and window animations built in and individually
switchable (each is an effect plugin ORBIT toggles from its own settings), multi-monitor,
HDR/VRR, fractional scaling, screen locking (kscreenlocker), night colour, input and
accessibility support, a mature output-management protocol (`kscreen-doctor`) and a
stable D-Bus API. It runs on llvmpipe in VMs without 3D. KWin is used **without
Plasma**: no plasmashell, no Plasma widgets; the desktop is ORBIT Shell.

## D-017 ORBIT Shell: C++/Qt Quick on layer-shell — DECIDED (2026-11-01); refines D-010

`desktop/orbit-shell`: one C++20 process (Qt 6.8) drawing every desktop surface as a
wlr-layer-shell client (LayerShellQt): living wallpaper and widgets (background layer),
the dock/taskbar, launcher, quick settings, notification centre, popups and OSD. System
data comes from real interfaces only: `/proc` and `/sys`, KWin's
`org_kde_plasma_window_management` and virtual-desktop protocols (granted through the
`.desktop` file's `X-KDE-Wayland-Interfaces`), freedesktop Notifications (the shell *is*
the server), MPRIS, NetworkManager (`nmcli`), PipeWire (`pactl`), BlueZ (`bluetoothctl`),
power-profiles-daemon, logind. Rejected: Quickshell (0.3 in backports only, young API),
plasmashell with an ORBIT theme (heavy, and the result looks like Plasma).
The design system is a QML module, `Orbit.UI`, shared with ORBIT's own apps.

## D-018 Desktop kernel profile: Debian config + ORBIT fragments — DECIDED (2026-11-01)

The smoke kernel (upstream `x86_64_defconfig` + fragment) has almost no hardware drivers.
The desktop kernel is the same pinned 6.18.59 source with Debian 13's hardware-complete
config as the base (`kernel/config/base/debian-6.12.113-amd64.config`), then
`orbit-x86_64.fragment`, then `orbit-desktop.fragment`; every fragment line is still
verified. It is built inside the trixie SDK chroot (gcc 14, the target's compiler, so
DKMS modules such as NVIDIA's build against it later) and packaged as `.deb` with
`bindeb-pkg`. Modules are signed with a per-build key (D-006 interim). DWARF/BTF are off
for now (build time); see BUILD_STATUS known issues.

## D-019 Live boot, login and boot splash — DECIDED (2026-11-01)

- Live ISO: Debian `live-boot` in the ORBIT kernel's initramfs, squashfs (zstd) root with
  an overlay, GRUB hybrid BIOS/UEFI with an ORBIT GRUB theme.
- Boot splash: Plymouth with an ORBIT script theme (frames rendered at build time from the
  ORBIT mark geometry), including the disk-encryption password prompt.
- Login: SDDM's Wayland greeter on KWin with an ORBIT QML theme that uses the same
  living-wallpaper shader as the desktop.
- Live user `orbit` with no password and passwordless admin rights (live media convention),
  listed in `/usr/share/orbit/live-only` so the installer can remove them.
- Automated tests select a dedicated GRUB entry through a QEMU SMBIOS OEM string
  (`orbit.test=desktop`); real hardware never carries it.

---


## D-020 Installer: Calamares 3.3 engine with an ORBIT interface — DECIDED (2026-11-01)

| Option | Verdict |
|---|---|
| **Calamares 3.3 (Debian 13 package) + ORBIT branding, QML sidebar, stylesheet, slideshow, configs** | Chosen. KPMcore partitioning (erase, alongside Windows, replace, manual), Btrfs subvolumes, LUKS, os-prober, GRUB for UEFI and BIOS, users, locale, keyboard: years of real-world use. ORBIT owns the look and every configuration file. |
| Own installer from scratch | Rejected: partitioning bugs destroy people's data; a new partitioner cannot be made as safe in reasonable time. |
| Debian installer (d-i) | Text/GTK, cannot be made to look like ORBIT, not a live-session installer. |

Safety rules enforced by configuration: erasing is never preselected (until 2026-12-07 no
choice was; since then only "Install alongside" = "Next to Windows", which keeps the other
system, at the owner's request; D-036), the summary page lists every change and the disk
by name and size, and Calamares asks "Install now?" before the first write
(`prompt-install: true`). Live-only users, sudo/polkit rules and the installer itself are
removed from the installed system.

## D-021 Snapshots and rollback: Btrfs + snapper + ORBIT recovery tooling — DECIDED (2026-11-01)

Layout created by the installer: `@` → `/`, `@home` → `/home`, `@snapshots` → `/.snapshots`,
`@log` → `/var/log`, `@cache` → `/var/cache` (compress=zstd:1, noatime). Snapshots cover
`@` only, so **rolling back the system never touches personal files** in `/home`.

- snapper (Debian package) takes pre/post snapshots around every apt transaction through
  its own `80snapper` apt hook, plus manual snapshots from the Recovery Center.
- `grub-btrfs` is not in Debian 13, so ORBIT ships `/etc/grub.d/42_orbit_snapshots`: the last
  snapshots appear in GRUB's "ORBIT snapshots" submenu.
- Booting a snapshot: snapshots are read-only; an initramfs hook (`orbit-snapshot`) layers a
  RAM overlay on top so the system runs normally without changing the snapshot.
- Restoring (`orbit-recovery restore N`, also from the Recovery Center): the current `@` is
  renamed `@.orbit-before-restore-<time>` (kept, so a restore can be undone), and a writable
  copy of the snapshot becomes `@`. Takes effect on the next boot.
- Recovery environment: the snapshot boot entries, plus the live ISO itself.

---

## D-022 ORBIT Browser: optional, deferred; Firefox ESR stays the default — DECIDED (owner, 2026-11-07)

A first-party browser would use Qt WebEngine (Chromium). Its security depends on how fast the
engine is patched, and Debian has historically given Qt WebEngine only limited security
support; rebuilding WebEngine is beyond the current build host. Implementation is deferred.
Firefox ESR (Debian security-supported) remains the default browser until a measurable
security-update requirement is defined and met (engine no more than an agreed number of weeks
behind Chromium stable security releases).

## D-023 Search index engine: Tantivy (Rust) — DECIDED (owner, 2026-11-07)

ORBIT's index service (`orbit-indexd`, planned) uses Tantivy: BM25 ranking, phrase queries,
fast, memory-safe, and it satisfies D-011 because indexing reads untrusted content. Tantivy is
not packaged in Debian, so its crates will be vendored with checksums and audited
(`cargo vendor`, `cargo audit`). Alternative kept on file: Xapian (C++, packaged in Debian).
Not started; the Rust toolchain enters the SDK only when this work begins.

## D-024 ORBIT Files builds on KIO — DECIDED (owner, 2026-11-07, conditional on dependencies)

File operations (copy, move, trash, undo, network places, archives, thumbnails) come from KDE's
KIO; ORBIT owns the QML interface. Condition checked 2026-11-07: the image already contains
`kio6`, `libkf6kiocore6`, `libkf6kiogui6`, `kio-extras` and `kio-fuse` (through Dolphin);
privileged edits would add `kio-admin`, whose only new dependency is `libpolkit-qt6-1-1`.
No Plasma packages are needed. Not started.

## D-025 Software Center: Flatpak + Flathub, optional and disclosed — DECIDED (owner, 2026-11-07)

Flatpak may be installed, but the Flathub remote is never added silently: the Software
Center or Welcome offers it with a plain explanation, every listing shows its source, and
PRIVACY_CHARTER.md gets a Flathub row (what is sent, when, how to remove it) before it ships.
Back end: PackageKit + libflatpak + AppStream. Not started.

## D-026 Session state service deferred until after 0.3 — DECIDED (owner, 2026-11-07)

`orbit-sessiond` (one per-user service owning network/audio/power/Bluetooth/stats monitors)
is not built in 0.3. After 0.3 it is built only if measurement shows the cost of duplicate
monitors (shell + Control Center + future apps) justifies changing the working shell.

## D-027 ORBIT Crawler: local projects only — DECIDED (owner, 2026-11-07)

The crawler runs user-defined local projects with mandatory robots.txt compliance and rate
limits. An ORBIT-operated public crawler or hosted search index is out of scope until much
later and depends on the legal-entity open item. Not started.

## D-028 orbit-report in 0.3 — DECIDED (owner, 2026-11-07)

A small diagnostic tool, part of milestone 0.3, that helps real-hardware testing:
user-initiated only (never on a timer, crash or boot), read-only, no network access, writes
one local archive and shows what it contains, removes personal details (user names, host
name, MAC/IP addresses, serial numbers, Wi-Fi names) and refuses to finish if any remain.
The privileged part (system journal) asks for the administrator password each time.

## D-029 ORBIT ships as Debian packages from a signed ORBIT repository — DECIDED (2026-11-07, milestone 0.3)

**Problem (audit, 2026-11-07).** Up to 0.2.0 the ORBIT kernel was installed into the image
with `dpkg -i` from a local file, and ORBIT Shell, the Control Center, themes and system
scripts were copied in with `rsync`, invisible to dpkg. Installed systems could update
Debian's packages but never ORBIT's own, including the kernel.

**Decision.**
- One Debian source package, `orbit` (`packages/orbit/debian`), built in the trixie SDK by
  stage 45 (`orbit-build packages`). Binary packages: `orbit-shell`, `orbit-control`,
  `orbit-session` (session, KWin/KDE/SDDM defaults, lock screen), `orbit-theme` (Plymouth,
  SDDM, GRUB, sounds, icon, fonts), `orbit-base` (os-release diverted from base-files, console banner in /etc/issue.d,
  initramfs defaults, installer helpers), `orbit-recovery`, `orbit-report`,
  `orbit-archive-keyring`, live-media-only `orbit-installer`, `orbit-live`, `orbit-tests`,
  and the metapackage `orbit-desktop`.
- Kernel: `linux-image-<release>` and `linux-headers-<release>` from `bindeb-pkg`, plus
  metapackages `linux-image-orbit` / `linux-headers-orbit` (see D-030).
- Repository: stage 48 (`orbit-build repo`, as the normal user) publishes everything to
  `~/orbit-work/repo` (pool + `dists/stable/main`), indexed with `apt-ftparchive` and signed
  (InRelease + Release.gpg, ed25519 key in `~/orbit-work/keys`, never in git). The public key
  is committed (`packages/keys/`) and shipped by `orbit-archive-keyring`, with the apt source
  `/etc/apt/sources.list.d/orbit.sources` (`Signed-By` the ORBIT key only). A published
  file is never replaced: changes need a new version (`ORBIT_REPO_REPLACE=1` exists only
  for unreleased development builds).
- The image (stage 55) installs ORBIT **from the repository with apt**, with signature
  checking, exactly as updates arrive. Versions: `0.3.0~rc1` for `ORBIT_VERSION=0.3.0-rc1`.

**Gap (owner item).** ORBIT has no public hosting yet, so `orbit.sources` ships
**disabled** (`Enabled: no`). Setting `ORBIT_REPO_URL` in versions.env enables it in the next
build. The update path itself is tested end to end against the local repository served
over HTTP (tests/installer/qemu-update-test.sh). Key custody is development-grade (no
passphrase, one machine) until the legal-entity / hosting item is decided.

## D-030 Kernel releases carry an ABI number — DECIDED (2026-11-07)

Kernel release `<version>-orbit<ABI>` (e.g. `6.18.59-orbit1`; `KERNEL_ABI` in versions.env),
package version `<version>-<ABI>`. A new ABI installs next to the running kernel instead of
overwriting it, so a failed kernel update still leaves the previous kernel in the boot menu,
and `linux-image-orbit` (version `<version>+orbit<ABI>`) pulls the newest one. Same scheme
as Debian's kernels. `CONFIG_LOCALVERSION` stays `-orbit` (verified); the ABI is appended by
kbuild's `LOCALVERSION`. Metapackage versions avoid four-part dotted numbers so that
orbit-report's IP-address filter does not mistake them for addresses.

## D-031 ORBIT lock screen as a look-and-feel package — DECIDED (2026-11-07)

Found while preparing 0.3: kdeglobals names the look-and-feel `org.orbit.desktop`, which
did not exist, and kscreenlocker's built-in fallback needs Plasma QML modules ORBIT does not
install (`org.kde.plasma.private.sessions`). Locking the screen (Meta+L, or KWin's automatic
lock after idle) would therefore leave the session locked with no way to unlock. ORBIT now
ships `/usr/share/plasma/look-and-feel/org.orbit.desktop` (package `orbit-session`) whose
`contents/lockscreen/LockScreen.qml` uses only QtQuick and QtQuick.Shapes and the greeter's
`authenticator` API (kscreenlocker 6.3). Alternative rejected: installing plasma-workspace
for its lock screen (pulls in large parts of Plasma, D-016).

## D-032 Live-only and test-only parts are packages the installer removes — DECIDED (2026-11-07)

- The live user's passwordless sudo/polkit rules are no longer written into the system
  image: `orbit-live-setup` creates them at boot in the live session's RAM overlay. The
  installer copies the read-only image, so they cannot reach an installed system.
- `orbit-installer`, `orbit-live` and `orbit-tests` are removed (purged) by the installer's
  packages step. The automated install test keeps `orbit-tests` by editing its RAM copy of
  `packages.conf` (as it already does for partition presets).
- The live ISO's GRUB main menu shows only ORBIT, automatic sign-in and "More options ›"
  (safe graphics, run from RAM, diagnostic, and the two automated-test entries).

## D-033 Privacy and security defaults — DECIDED (2026-11-07, owner asked for privacy/practicality improvements)

Shipped by `orbit-base` (and the live/installer configuration), each overridable the normal
Debian way (a file in /etc):

| Default | Why | Cost / escape hatch |
|---|---|---|
| Firewall: incoming connections blocked (`orbit-firewall.service`, own nftables table `inet orbit`) | SECURITY_MODEL "Everyday" profile; protects on public networks | LAN game hosting, Remote Play, file sharing, VM networking need an opening; `systemctl disable --now orbit-firewall` until a firewall UI exists |
| sysctl hardening (kptr/dmesg restrict, ptrace scope 1, protected FIFOs/files, no redirects, no TIOCSTI, kexec off) | standard desktop hardening (Ubuntu/Fedora-level) | debuggers attaching to running programs need sudo |
| Gaming sysctl: `vm.max_map_count=1048576`, `split_lock_mitigate=0` | Proton games crash or stutter without them (SteamOS/Fedora values) | none for desktops |
| Wi-Fi `cloned-mac-address=stable`, IPv6 privacy addresses | networks cannot follow the computer between places | networks that admit only registered MACs: set "Permanent" for that connection |
| Firefox ESR policy: no telemetry, studies, Pocket, sponsored content, suggestions or link prefetching; HTTPS-only (overridable per site); strict tracking protection | Privacy Charter: no data collection by default | some HTTP-only sites show a warning first |
| fwupd's daily metadata timer off | no connection the user did not ask for | firmware updates on request (`fwupdmgr refresh`) |
| Installer: no internet check; passwords of at least 8 characters unless the user unticks "Require strong passwords" | charter; weak 4-character minimum | — |
| Live session: NTFS mounts read-only | trying ORBIT must never change a Windows installation (SECURITY_MODEL §7) | write access to NTFS needs an installed system |
| System log: 4 weeks / 500 MB; shell history ignores commands with a leading space | data minimisation | — |
| ORBIT Shell: local cover art only; images removed from notification text; only web/mail links open from notifications; Wayland grants limited to what the shell uses; Dev widget does not run git in repositories whose config can run programs | network beacons and code execution from untrusted content | streaming-service cover art is not shown |

Practical fixes made at the same time: Display changes revert after 15 s unless kept, and
the only active display cannot be switched off; restart/shut down from the launcher, stopping
system services, switching back to or deleting a saved system ask for a second click;
essential services cannot be stopped from the Control Center; parsed command output is
forced to C.UTF-8; file search skips hidden/build folders, cancels superseded searches and
ranks results; notification history is capped at 200; monthly Btrfs scrub; snapshot names
cannot break the snapshot list; the Recovery Center's "Restart now" no longer depends on an
English message.

---

## D-034 ORBIT becomes RIVEN Linux; "Prime" direction; how the Centers are built — DECIDED (owner, 2026-12-05/06)

**Decision.** The owner chose concept E "Prime" from `riven-concepts/` and asked for it to be built as a working OS. Implementation choices (roadmap `docs/superpowers/plans/2026-12-05-riven-prime-roadmap.md`): RIVEN Shell (ex-ORBIT Shell) on KWin stays the desktop, not Plasma's shell; a clean rename without upgrade shims (the ORBIT repository was never hosted); Centers are pages of the Control Center backed by small, allowlisted polkit helpers (`riven-scan`, `riven-tools`, `riven-games`, `riven-privacy`); browser = Firefox ESR + uBlock Origin locked by policy; Tor = official Tor Browser (no renamed fork, Tor brand policy); scanner = ClamAV + RIVEN YARA rules + RIVEN detectors; Gaming Center reads the real Steam/Heroic/Lutris libraries.

**Consequences.** Common security tools are preinstalled (owner request); the rest install from Debian only by name from `/usr/share/riven/security/toolkit.json`. Automatic connections added: ClamAV signature updates and uBlock filter lists (PRIVACY_CHARTER.md §2).

## D-035 RIVEN Move: how migration works — DECIDED (owner request 2026-12-06)

**Decision.** Migration is one engine (`riven-move`, Python, runs as the user) with three sources: (1) another computer over the home network: RIVEN shows a 6-character pairing code and a one-line command; the old computer runs a script RIVEN serves (PowerShell with the built-in tar.exe/curl.exe on Windows 10+, POSIX sh + curl/tar on macOS and Linux), so nothing is installed there; (2) a Windows or Linux partition on the same computer, opened read-only with udisks; (3) a drive or folder. Every source ends in the same review and the same one-click apply. Root is needed only for two narrow actions in `riven-move-root`: installing Debian packages named in `apps.json`, and a firewall opening for TCP 47800 from private addresses that lives only while the Move process lives.

**What moves and how.** Files merge without overwriting. Firefox and Thunderbird profiles are copied whole (logins.json + key4.db and cookies are portable across operating systems), become the default, and lose only locks, caches and the old platform's compatibility records. Chromium browsers encrypt passwords and cookies with the operating system (DPAPI/Keychain), so RIVEN never extracts them: it moves bookmarks (Netscape HTML import) and asks the user to export passwords from the browser, then encrypts them into Firefox with Firefox's own NSS library and wipes the export. Wi-Fi comes from Windows' own `netsh wlan export key=clear` after a UAC prompt. Apps are mapped by name to Debian packages, Flathub ids, the Gaming Center (Steam licence) or a web page; replacements are labelled "instead of".

**Not done, on purpose.** No decryption of Chrome/Edge passwords or cookies outside the browser (that is what password-stealing malware does). No reading Mac disks (Debian has no APFS reader): Macs move over the network. The local-network transfer is plain HTTP: it stays inside the home network and is gated by the code and private-address checks; encryption is a follow-up (D-035a, open).

## D-036 Plain installer: fewer choices, plain words — DECIDED (owner feedback 2026-12-07)

The owner booted the USB stick on their own PC (Windows on it, wants dual boot): "why tf is
there an install menu that no one understands 90% of".

**Decision.** Keep the Calamares engine (D-020: its partitioning is what keeps Windows safe)
but show only what a person has to decide, in plain English.

- **Pages:** Start → Disk → You → Check → Install → Done. "You" is three short pages in a
  row, shown as one step in the sidebar ("1/3 Time zone", "2/3 Keyboard", "3/3 Name,
  password"); time zone and keyboard come filled in, so they are usually just Next.
- **Disk:** "Next to Windows (recommended)" is preselected, with the size slider; "Use the
  whole disk" says in red that it deletes everything, Windows included. Hidden by configuration:
  manual partitioning, the swap choice (always a swap file), the filesystem choice (always Btrfs,
  D-021), LVM, and the "EFI"/"GPT" chips. Calamares 3.3 has no setting to hide "Replace a
  partition" (shown when a big enough partition exists), so it is labelled "for experts" and
  says that it deletes the part you click. The "whole disk" text tells the user to stop if
  "Next to Windows" is missing (BitLocker or a full disk; Calamares 3.3 shows its own message
  line above the choices only in error cases, so that line cannot carry this). "Lock RIVEN with a disk password" (encryption) stays,
  unticked: it is one line, and the encrypted install test uses it.
- **You:** name, sign-in name (filled in from the name), password with one rule, shown up front:
  at least 4 characters (revised 2026-12-12, previously 8, no hidden dictionary or character-class checks, no "Require strong
  passwords" box). The computer name is not asked: the image's `riven` stays.
- **Words:** every text comes from `installer/plain-english/calamares_en.ts`, compiled by
  `installer/plain-english/build.sh` to `/usr/share/calamares/lang/calamares_en.qm`, which
  Calamares loads before its built-in English (no "partition", "mount point", "bootloader",
  "EFI system partition" in the main texts; the Check page still names every disk and part
  with its size). A language picked on Start shows Calamares' normal translation of that
  language. `build.sh` fails if a source text no longer occurs in the installed Calamares.
- **Kept, although dropping them was proposed: Time zone and Keyboard, folded into "You".** The
  live system runs on UTC with a US keyboard, RIVEN makes no GeoIP lookup (PRIVACY_CHARTER.md),
  RIVEN has no time-zone or keyboard setting after installation, and with the wrong keyboard the
  password typed on "You" may not work at the login screen. Calamares cannot put them on the
  name page, so they stay pages, but after Disk and as part of "You". Both are pre-filled: the
  time zone from `locale.conf`, the keyboard guessed by Calamares from the language and time
  zone. A truly detected time zone would need a server (GeoIP), which RIVEN does not ask.
- **The keyboard choice now reaches the session.** RIVEN's KWin does not follow
  systemd-localed. Before, a layout picked in the installer reached only the login screen,
  not the live session (so the password was typed in US layout) nor the installed session
  and lock screen. Now `riven-install` copies each change into the live session's KWin while
  the installer is open, and `keyboard-to-kde` writes the choice to the new system's
  `/etc/xdg/kxkbrc` (a user's own `~/.config/kxkbrc` still wins).
- **Safety unchanged:** erasing is never preselected; Check lists every change with the disk
  name and size; "Ready to install?" comes before the first write.

**Rejected.** Calamares' QML pages (welcomeq, localeq, usersq) for full control of the layout:
partitioning has no QML page, and the keyboard-driven install test relies on the widget pages.

## Open items needing the owner (not blocking Phase 0–1)

- ~~D-003a multilib~~: decided 2026-10-29 (native multilib).

- ~~D-008 filesystem default~~: decided 2026-11-01 (Btrfs, D-021).
- **Licence for ORBIT's own code** (e.g. GPL-3.0-or-later vs Apache-2.0/MIT). It affects
  contributions and is needed before the first public release.
- **Legal entity and hosting.** The privacy policy and terms need a named controller, and
  package repositories need signing-key custody and hosting.

## D-037 Live USB saves a problem report onto the stick — DECIDED (owner feedback 2026-12-07)
The owner tested on his PC (ASRock B850M-C, RTX 5060 Ti, Realtek RTL8851BE Wi-Fi + TP-Link RTL8821AU USB stick):
"installing doesn't work", "Wi-Fi doesn't work". He is not a programmer and can't type commands, so the live
session (USB stick only) runs `riven-save-report` by itself 2 minutes after the desktop appears and whenever the
installer closes: riven-report (personal details removed, D-028) + installer log + quick facts (graphics driver,
Wi-Fi, Windows disk state) + a screenshot, written to `riven-reports/` on the stick. Nothing is sent anywhere.
This is the one exception to D-028's "never runs by itself": only on the live stick, only onto that stick.
Installed systems are unchanged. Also: the installer checks for Windows Fast Startup (ntfs-3g.probe 14/15) and
explains how to turn it off before starting; Realtek rtw89/rtw88 power saving off; rtw88_8821au enabled.

## D-038 LibreWolf: fingerprinting protection instead of resistFingerprinting — DECIDED (lead, 2026-12-08)
LibreWolf turns on `privacy.resistFingerprinting` (RFP), which also caps animations, scrolling and video at 60 frames
per second: on the owner's ~84 Hz screen (and any 75–240 Hz one) the browser stutters. RIVEN now ships
`privacy.resistFingerprinting=false`, `privacy.fingerprintingProtection=true` and
`privacy.fingerprintingProtection.pbmode=true`: Firefox's newer fingerprinting protection keeps hiding the details
trackers use (canvas, fonts, hardware) in normal and private windows, without the frame cap. It is a default, not a
lock: `riven-app-seed` copies `librewolf.overrides.cfg` (`defaultPref` lines) to `~/.librewolf/` once per account,
only when there is none, and about:config or Control Center → Add-ons → Browser → "Resist fingerprinting" (user.js)
can turn RFP back on. Not via `policies.json`: its Preferences policy only takes a fixed list of pref prefixes
(see `tests/privacy/test_browser_policy.py`), and LibreWolf's own config sets RFP after the system defaults.
Trade-off: RFP hides a little more (time zone, window size rounding); users who want that turn the add-on on.
Accounts seeded before dev5 (stamp `apps-v1`) keep LibreWolf's RFP until the file is added by hand.

## D-039 RIVEN Move never fills the disk; big Windows folders are linked, not copied — DECIDED (lead, 2026-12-12)
On the owner's PC (2026-12-09) the installer accepted a 29.5 GB RIVEN partition and, at the first login, RIVEN
Move (Welcome → "Move everything" → From this disk → Choose → review with everything ticked → Move everything,
i.e. `riven-move apply`) copied 25 GB of the Windows Desktop and Documents into it. The disk hit 100 % within two
minutes: NetworkManager could not save Wi-Fi, journald stopped, everything slowed down
(`docs/maintenance/2026-12-12-system-diagnosis.md`).

**Decision.**
- **Measure before copying.** `riven-move` sizes every item (and the big things in it) and compares the plan with
  the target filesystem's free space (`statvfs` f_bavail) minus a reserve of **max(5 GB, 10 % of the filesystem)**,
  counting 5 % plus one 4 KB block per file on top for Btrfs. If it doesn't fit, **nothing is copied**: the review
  shows the sizes, and RIVEN first switches folders to Link, then leaves the biggest out, until it fits.
- **Stop while copying.** Before each file (cheaply: re-measured every 64 MB, every file over 16 MB, or every second)
  the move stops when free space would fall below the reserve; what is already moved stays, the rest is reported as
  not moved. Receiving over the network is checked the same way and the staging folder is removed.
- **Link instead of copy.** A folder on a Windows (NTFS) partition of a fixed disk can be linked: `~/Windows Desktop`
  etc. point into a persistent **read-only** mount at `/mnt/windows`, set up once by `riven-move-root link-mount`
  (polkit `org.riven.move`) as one `/etc/fstab` line: `ntfs3 ro,nofail,x-systemd.automount,device-timeout=10s`,
  owned by the user, nothing executable. Windows is never mounted writable. When copying, big things stay on
  Windows and are linked by default: disk images (ISO, IMG, VHD…), game files/ROMs, archives over 1 GB, game
  folders over 1 GB and any file over 4 GB. USB drives and network moves can't be linked (the links would break).
- **Auto-move is opt-in and size-checked:** the network "move everything automatically" switch is off by default
  and starts only when the whole plan fits.
- **Low-disk warning:** `riven-space-watch` (user timer, every 10 minutes while the RIVEN session runs) warns below
  2 GB or 5 % free on `/` or the home folder, with buttons for Disk Usage and the Storage page; it reminds again after
  4 hours or when free space halves (state in `$XDG_RUNTIME_DIR`, which works on a full disk).
- **Installer:** non-blocking advice when RIVEN would get less than 40 GB ("works best with 40 GB or more; with less,
  don't copy big Windows folders"), in `riven-install` and in the Disk page's size line.

**Rejected.** Hard-blocking small partitions (some PCs only have ~30 GB to spare, and RIVEN itself fits); copying and
deleting the Windows originals (Move never changes the old system, D-035); a read-write Windows mount for links.
