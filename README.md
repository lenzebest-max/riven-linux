<p align="center"><img src="assets/branding/riven-mark.svg" width="96" alt="RIVEN mark"></p>

<h1 align="center">R I V E N&nbsp;&nbsp;linux</h1>

RIVEN is a Linux distribution with its own kernel build, desktop shell, applications and
identity, on a Debian 13 package base (DECISIONS.md D-015). It aims to be beautiful,
privacy-first, good for gaming and development, and easy to switch to from Windows.

## Leviathan · RIVEN Linux 1.0 Public Beta 1

[Website](https://lenzebest-max.github.io/riven-linux/) · [Download Release Candidate 1 ISO](https://riven-iso.wisp-server-workers.workers.dev/riven-1.0.0-rc1-x86_64.iso) · [Verify the ISO](RELEASE.md) · [Release notes](https://github.com/lenzebest-max/riven-linux/releases/tag/v1.0.0-rc1) · [**Beta tester handbook**](beta/HANDBOOK.md) · [Known issues](beta/KNOWN-ISSUES.md)

This repository includes RIVEN source, desktop shell, installer, kernel configuration, package definitions, image build scripts, tests and website. Upstream dependencies are fetched during builds. The repository is a development snapshot. It has not been verified as an exact match for the ISO.

**Test build.** Release Candidate 1 is the last step before RIVEN 1.0: a friendlier Welcome, plainer settings, Bluetooth pairing, Desktop Studio with ready-made themes, and Firefox as the browser. The image contains 1,972 packages on Debian 13 with kernel 6.18.59-riven1. Tested in virtual machines with UEFI and BIOS: this build starts, its desktop, lock screen and problem reports work, and a full installation on an empty disk passed, including going back to a snapshot. It has not been tried on a real PC yet, and installing it next to Windows was not tested for this build. Try it in a VM or a live session first. Follow [the live USB instructions](RELEASE.md) for this release. Older guides refer to earlier builds and a separate USB zip.

## Build

Requires a Linux build host. On Windows that is WSL2; see
[docs/dev-environment.md](docs/dev-environment.md).

```bash
sudo apt-get install --no-install-recommends $(grep -v '^#' build/host-deps-debian.txt) mmdebstrap debian-archive-keyring apt-utils gnupg
build/riven-build env-check
build/riven-build repo-key               # once, as your normal user: the repository signing key

# The RIVEN desktop (graphical live ISO). Root stages need sudo (chroots, bind mounts).
sudo -E build/riven-build kernel-desktop # RIVEN kernel + headers + metapackages (.deb)
sudo -E build/riven-build packages       # RIVEN's own packages (shell, Control Center, ...), unit-tested
build/riven-build repo                   # publish both to the signed repository (~/riven-work/repo)
sudo -E build/riven-build rootfs-desktop # Debian 13 base (cached)
sudo -E build/riven-build image-desktop  # base + RIVEN from the repository, via apt
sudo -E build/riven-build iso-desktop    # squashfs + themed GRUB hybrid BIOS/UEFI ISO
# or all of the above in order:  sudo -E build/riven-build desktop

sudo -E build/riven-build test-desktop   # boot it to the desktop in QEMU (BIOS + UEFI)
sudo tests/installer/qemu-install-test.sh uefi   # install with the real installer, then check it
```

From Windows PowerShell: `.\build\riven-build.ps1 <stage>` (root stages run as root in WSL
automatically). Run one heavy stage at a time; close large programs first (the build PC
has 15 GB of RAM).

| Stage | What it does | Typical time |
|---|---|---|
| `kernel-desktop` | 6.18.59-riven\<ABI\>, Debian config + RIVEN fragments, `.deb` + metapackages | ~16 min (full) |
| `packages` | 12 RIVEN packages, unit tests, generated artwork and sounds | ~3 min |
| `repo` | signed apt repository | seconds |
| `rootfs-desktop` | Debian 13 base, cached until `packages/riven-desktop.list` changes | ~10 min |
| `image-desktop` | RIVEN from the repository, live user, initramfs, lock-screen check | ~4 min |
| `iso-desktop` | squashfs + themed GRUB hybrid BIOS/UEFI ISO | ~5 min |

Outputs: `~/riven-work/out/` (ISO and `.sha256`, `packages/`, `kernel-desktop/`,
`riven-desktop.packages`, `test-results/`); ISOs are also copied to `out/` here.

## Try it

- **Virtual machine:** [docs/TESTING-VIRTUALBOX.md](docs/TESTING-VIRTUALBOX.md).
- **Real PC from a USB stick (live, changes no disk):** [docs/REAL-HARDWARE.md](docs/REAL-HARDWARE.md).
- **Browser simulator** (smoke image): `.\sim\start-riven-sim.ps1`, see [sim/README.md](sim/README.md).

## Documents

| | |
|---|---|
| [CHECKLIST.md](CHECKLIST.md) | every feature's status and evidence |
| [BUILD_STATUS.md](BUILD_STATUS.md) | test results of the current ISO |
| [CHANGELOG.md](CHANGELOG.md) | what changed in each release |
| [ARCHITECTURE.md](ARCHITECTURE.md) | layers, boot and session, build pipeline, privilege model, repo layout |
| [DECISIONS.md](DECISIONS.md) | every major technical choice, alternatives, open questions |
| [ROADMAP.md](ROADMAP.md) | phases with testable exit criteria |
| [docs/IMPROVEMENTS.md](docs/IMPROVEMENTS.md) | improvement backlog |
| [SECURITY_MODEL.md](SECURITY_MODEL.md) | threat model, what exists today, security profiles |
| [PRIVACY_CHARTER.md](PRIVACY_CHARTER.md) | commitments and the full list of connections RIVEN makes |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | brand, colour, type, motion, sound |

## Principles

No telemetry by default · no ads · no forced accounts · local-only file scanning · AI that
sees nothing unless you share it · never touches your Windows install without asking ·
no feature is called done until it's tested.
