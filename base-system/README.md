# base-system/

## smoke/: Stage-0 smoke userspace (exists)

A static BusyBox userspace with RIVEN's own `init`. It exists only to prove the kernel, boot
chain, ISO and test harness (DECISIONS.md D-002). It will **not ship** in releases.

`init` mounts the API filesystems, renders the selected boot style
(`riven.boot=minimal|cinematic|diagnostic|interactive`), runs self-tests against the booted
kernel (filesystem support, Landlock, `/dev/ntsync`, cgroup2, os-release) and prints
`RIVEN_BOOT_OK` or `RIVEN_BOOT_FAIL` on the console and serial port. With `riven.test=1` it
powers off afterwards (used by `tests/boot/qemu-boot-test.sh`).

## lfs/: the LFS base (parked, D-015)

**Parked on 2026-11-01:** RIVEN's desktop uses Debian 13 packages (D-015). Chapter 5 of
the multilib toolchain was built on 2026-10-29 (stamps 00..06 in `~/riven-work/lfs/stamps`);
nothing after it. The notes below describe that work as it was left.

RIVEN follows **Multilib LFS 13.1** (systemd), https://www.linuxfromscratch.org/mlfs/view/13.1/:
the official LFS 13.1 book plus 32-bit (`m32`) support, per decision D-003a. 32-bit libraries
go to `/usr/lib32`.

| Stage | Book chapters | Runs as | Output | State |
|---|---|---|---|---|
| `40-lfs-toolchain.sh` | 4.2 + 5: binutils pass 1, gcc pass 1 (m64,m32), Linux API headers, glibc 64+32, libstdc++ | build user | `$LFS/tools` + glibc in `$LFS` | built 2026-10-29 (C/C++ link check passed for m64 and m32) |
| 41-lfs-temp-tools | 6 (cross-compiled temporary tools) | build user | `$LFS` | not started |
| 50-lfs-chroot | 7 (chroot, additional temporary tools) | root (chroot) | usable chroot | not started |
| 60-lfs-system | 8–9 (final system, systemd) | root (chroot) | packages under `packages/base/` | not started |
| 70-live-image | 10–11 + RIVEN | root | squashfs live root + boot initramfs | not started |

`$LFS` is `$RIVEN_WORK/lfs/root`. Stage 40 runs each package in the book's clean environment
(`env -i`, `LC_ALL=POSIX`, `PATH=$LFS/tools/bin:/usr/bin`) and is resumable: finished steps
leave a stamp in `$RIVEN_WORK/lfs/stamps/`. The book's sanity checks are turned into hard
assertions, and an RIVEN acceptance step links C and C++ programs for both ABIs.

**Pinned sources.** `lfs/wget-list` (MLFS 13.1 `wget-list-systemd`) and `lfs/md5sums` are
unmodified upstream copies (fetched 2026-10-29): 96 files, the LFS 13.1 set plus `isl-0.28`
and one OpenRC patch MLFS lists. Every file shared with plain LFS 13.1 has an identical MD5.
Key versions: gcc 16.2.0, glibc 2.44, binutils 2.47, systemd 261.2. MD5 alone is weak, so
`fetch-sources.sh` also records each file's SHA-256 in `sha256.manifest` on first
verification (trust-on-first-use, anchored by HTTPS and the published MD5) and enforces it
afterwards.

**Deviation from the book.** LFS 13.1 installs Linux 7.1.8 API headers. RIVEN runs the 6.18
LTS kernel (D-004). Headers newer than the running kernel mostly work, because glibc falls
back on `ENOSYS`, but they let userspace compile in support for interfaces the shipped kernel
lacks. RIVEN therefore installs headers from its own 6.18.59 kernel in chapter 5, so headers
and runtime match.

Every chapter 8 package becomes a `PKGBUILD` under `packages/base/` (D-007). The final system
is therefore assembled with pacman and is updatable, not a one-off hand build.
