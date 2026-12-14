# Development environment

## Build host

RIVEN is built on Linux. On this project's Windows 11 workstation that is **WSL2 (Kali
Linux 2026.3)**. Any Debian/Ubuntu-family host works the same way. WSL is only the build
machine: the ISO it produces boots on real hardware and in VMs with no WSL involvement.

```powershell
# From Windows (repo folder):
.\build\riven-build.ps1 env-check
.\build\riven-build.ps1 all
```

```bash
# From inside WSL/Linux:
bash "/mnt/c/Users/Example/Desktop/Riven linux/build/riven-build" all
```

Artifacts land in `~/riven-work/out/` inside WSL. The ISO is also copied to `out/` in the
repo folder for Windows tools.

### Host packages

Listed in `build/host-deps-debian.txt`:

```bash
sudo apt-get install --no-install-recommends $(grep -v '^#' build/host-deps-debian.txt)
```

### Why the build tree is not on C:

`/mnt/c` (DrvFs/9P) is case-insensitive, does not keep Unix permissions or device nodes, and
is many times slower for compilation. `build/lib/common.sh` refuses to use a work directory
under `/mnt/`.

## Speeding up QEMU tests: KVM inside WSL (optional)

This WSL instance currently has no `/dev/kvm`, so boot tests use TCG emulation (correct,
roughly 5–20× slower). Windows 11 supports nested virtualisation on AMD and Intel CPUs. To
enable it, create or edit `C:\Users\<you>\.wslconfig`:

```ini
[wsl2]
nestedVirtualization=true
memory=12GB        # optional: more RAM for parallel builds (default is half of host RAM)
```

Then run `wsl --shutdown` from PowerShell. **This stops every running WSL distro.** Inside
WSL, give your user access with `sudo usermod -aG kvm $USER` (re-login afterwards). The test
harness uses KVM automatically when `/dev/kvm` is writable.

## Known issue: slow downloads inside WSL (this workstation)

Measured 2026-10-29: **84 KB/s inside WSL vs 12 MB/s on Windows** to the same CDN (Wi-Fi
host, WSL in default NAT mode). This is a known WSL2 NAT/Wi-Fi problem, not an RIVEN one.

**Fix (recommended, owner action).** Add this to `C:\Users\<you>\.wslconfig`, then run
`wsl --shutdown`:

```ini
[wsl2]
networkingMode=mirrored
```

If that does not help, disabling Large Send Offload on the WSL virtual adapter (elevated
PowerShell: `Disable-NetAdapterLso -Name "vEthernet (WSL*)"`) is the other common fix.

**Workaround used until then.** Download on Windows and hand the files to Linux. Integrity
is unaffected because verification happens inside Linux:
- Sources: put the tarballs in `~/riven-work/sources/`; `fetch_verified` checks the pinned
  sha256 and never re-downloads a file that is present and correct.
- apt packages: `apt-get install --print-uris` lists the URLs; fetch them on Windows, copy
  them to `/var/cache/apt/archives/`, then run the normal `apt-get install`. apt verifies
  every cached `.deb` against the hashes in its signed index.

## Testing on real hardware

1. Verify the ISO: `sha256sum -c riven-*.iso.sha256`.
2. Write it to a USB stick with Rufus (DD mode), Ventoy or `dd`. This erases the stick.
3. Boot from the USB stick via the firmware boot menu. The Stage-0 smoke image runs entirely
   from RAM and **does not touch any disk**.

## Safety rules for development

- Never run partitioning or `mkfs` against host disks. Installer work uses `qemu-img` disk
  images only.
- Windows-migration tests use synthetic NTFS images (`mkntfs` on a loop file), never the
  real `C:` drive.
