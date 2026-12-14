# RIVEN Linux — Security Model

This document describes the security design. **Almost all of it is not implemented yet.**
The per-control state lives in [BUILD_STATUS.md](BUILD_STATUS.md). Nothing here is a claim
about the current images except where marked **[in kernel config]**: built into the RIVEN
kernel and verified at build time, with some checked at boot by the smoke-image self-tests.

## 0. What exists today (0.3.0-rc1)

| Control | State |
|---|---|
| Kernel hardening options (§4) | in the kernel config, verified at build time |
| Package authenticity | Debian's signed archive; RIVEN's own signed repository (D-029), apt verifies with `Signed-By` the RIVEN key only. Development key custody (no passphrase, one machine) |
| RIVEN updates on installed systems | the mechanism works (tested against a local repository); the RIVEN source ships disabled until the repository is hosted |
| Privileged RIVEN actions | two polkit actions running fixed programs: `org.riven.recovery` (auth_admin_keep), `org.riven.report` (auth_admin, read-only) |
| Accounts | installer account in `sudo`, root locked; minimum password length 8 (weak passwords only if "Require strong passwords" is unticked) |
| Firewall | `riven-firewall.service`: incoming connections blocked except replies, loopback, ICMP, DHCPv6, mDNS ("Everyday" inbound part, D-033); no UI yet |
| Kernel settings | `/usr/lib/sysctl.d/60-riven.conf`: kptr/dmesg restrict, ptrace scope 1, protected FIFOs/files, no ICMP redirects, no TIOCSTI, kexec disabled |
| Network privacy | Wi-Fi stable per-network random MAC, IPv6 temporary addresses |
| Shell hardening | KWin protocol grants limited to window list + virtual desktops; Dev widget never runs `git status` in repositories whose config could run programs; notification text cannot load remote images or open non-web links |
| Live session | Windows (NTFS) drives mount read-only |
| Disk encryption | LUKS1 offered in the installer (D-020) |
| Live-media admin rules | created in RAM at boot only; never on installed systems (D-032) |
| Screen lock | KWin's locker with RIVEN's lock screen (D-031); automatic lock after 5 idle minutes (KDE default) |
| Firewall UI and profiles, AppArmor profiles, Flatpak sandboxing, USBGuard, ClamAV, `rivend` | **not built** |
| Secure Boot | **not supported** (D-006): RIVEN's kernel and GRUB are not signed by a key shim trusts |
| Test hooks | `riven-tests` (inert unless `riven.test=desktop` is on the kernel command line) ships on the live ISO and is removed by the installer |

## 1. Goals and non-goals

**Goals.** Protect the user's data and accounts from malicious or compromised applications,
network attackers and physical theft (with encryption enabled). Keep updates authentic. Make
the secure path the easy path. Explain every security prompt in plain language.

**Non-goals.** Defending against an attacker with persistent physical access to an unlocked,
running machine. Defending against malicious firmware. Guaranteeing malware detection.

## 2. Threat model

| Threat | Primary controls |
|---|---|
| Malicious or compromised app | Flatpak/bubblewrap sandboxing, portals, per-app permissions, Landlock, AppArmor profiles, no GUI app runs as root |
| Tampered packages or updates | GPG-signed packages *and* signed repository databases; pinned keys; HTTPS transport; verify before install |
| Network attacker | nftables default-deny inbound firewall, no listening services by default, DNS-over-TLS option |
| Laptop theft | LUKS2 full-disk encryption offered in the installer; Secure Boot where available (D-006) |
| Privilege escalation through RIVEN's own tools | single privileged broker (`rivend`) in Rust, polkit per capability, D-Bus input validation, systemd sandboxing directives on every RIVEN service |
| Over-reaching AI assistant | broker-mediated tools, no root, user confirmation for sensitive actions, append-only action log (§6) |
| Damage to the Windows install during migration | read-only NTFS mounts only; detect BitLocker, hibernation and Fast Startup and refuse rather than force (§7) |

## 3. Security profiles

The user picks one in the installer or Control Center → Security. Switching is reversible and
each change is listed before it is applied.

| Control | Everyday (default) | Enhanced | Maximum Security |
|---|---|---|---|
| Inbound firewall | deny all except established; LAN discovery (mDNS) allowed | deny all; mDNS off | deny all; outbound allow-list mode available |
| Flatpak permissions | as declared by the app; dangerous ones (full home/host fs, device=all) flagged in the Store | dangerous permissions require explicit approval at install | broad filesystem and device access denied unless granted per app |
| Native app confinement | AppArmor profiles for network-facing services | AppArmor enforce for all profiled apps | enforce + Landlock wrappers for profiled CLI tools |
| Kernel hardening | defaults below | + `kernel.kptr_restrict=2`, `dmesg_restrict=1`, unprivileged BPF off | + `lockdown=integrity`, module signature enforcement, `init_on_free=1` |
| Real-time file scanning | off (on-demand only) | Downloads folder | home directory |
| USB devices | allowed | new devices notify | new devices blocked until approved (USBGuard) |
| Updates | notify; one-click apply | auto-download security updates | auto-apply security updates with pre-update snapshot (if D-008 allows) |
| Telemetry | none (all profiles) | none | none |

Expected costs are documented next to each setting: Maximum Security may break some games'
anti-cheat, unsigned out-of-tree drivers (e.g. some NVIDIA setups) and unknown USB devices.

## 4. Kernel baseline [in kernel config]

Built with Landlock, Yama, AppArmor, Lockdown LSM and BPF LSM (`CONFIG_LSM`), plus
`HARDENED_USERCOPY`, `FORTIFY_SOURCE`, `STACKPROTECTOR_STRONG`, KASLR (`RANDOMIZE_BASE`),
`INIT_ON_ALLOC_DEFAULT_ON`, seccomp-BPF and user namespaces (needed by Flatpak, Steam's
pressure-vessel and browsers). Verified in `build/stages/10-kernel.sh`. The smoke image's
boot self-tests also check that Landlock is active at runtime.

## 5. Supply chain

- Every upstream source is pinned by URL and sha256 (`build/config/versions.env`) and verified
  before use. **[exists]**
- Planned: verify upstream GPG signatures where offered (kernel.org `sha256sums.asc`, GNU
  `.sig`), not only checksums.
- Planned: RIVEN packages signed with an offline primary key and a rotating signing subkey.
  Repository databases are signed too (prevents downgrade/freeze attacks). Key custody depends
  on the open "legal entity and hosting" item in DECISIONS.md.
- Planned: reproducible builds so third parties can verify binaries match sources.

## 6. AI permission boundary

1. The assistant runs as the user, unprivileged, in a sandbox with no filesystem access by
   default.
2. Files, terminal output and system state are shared with it **only** by explicit user
   action ("share this error", "let RIVEN AI read this folder"), scoped and revocable.
3. Cloud providers never receive content unless the user enabled that provider and approved
   that specific request. Credentials, password-manager data and private keys are always
   filtered out and are never eligible.
4. Commands the assistant proposes are shown with a plain-language explanation and a risk
   level. Anything that writes outside the user's home, needs root, deletes data or touches
   the network configuration requires an explicit confirmation for that command. There is
   no "always allow" for destructive classes.
5. Every proposal, approval, execution and result is appended to
   `~/.local/state/riven/ai-actions.jsonl` and visible in the AI history view.

## 7. Windows-partition safety rules (migration)

- Detection is read-only (partition type GUIDs, `blkid`, filesystem headers).
- Mounts are `ntfs3` read-only. RIVEN never mounts Windows read-write automatically.
- **BitLocker:** detected and reported. Unlocking requires the user's recovery key via
  `cryptsetup` BitLocker support, read-only, and the key is never stored.
- **Hibernation / Fast Startup:** a dirty or hibernated NTFS volume is not mounted. The user
  gets instructions to fully shut down Windows (`shutdown /s /t 0` or disabling Fast
  Startup).
- No migration step deletes or modifies anything on the Windows side.

## 8. Local file scanning

ClamAV engine (D-012) with an RIVEN policy layer. Scanning is **local only**; files are never
uploaded. Detections show the signature name, the reason and a confidence note. Default action
is **quarantine** (moved to a root-owned store with the original path recorded, restorable).
Automatic deletion happens only if the user configures that policy. Strictness levels map to
ClamAV heuristics and PUA options. RIVEN never claims complete malware detection.

## 9. Vulnerability disclosure (draft policy)

Until project infrastructure exists, the policy is a draft: reports go to a private security
contact (to be published as `SECURITY.md` and `/.well-known/security.txt` on the project site).
Acknowledgement target is 3 working days, with coordinated disclosure and a default 90-day
embargo. Reporters acting in good faith are credited if they wish and will not face legal
action.
