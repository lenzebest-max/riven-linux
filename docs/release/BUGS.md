# RIVEN bug tracker (QA)

Owner: QA / release (session len-cc). Mirror of the public GitHub issues for things found by the team.
Testers report on GitHub (`.github/ISSUE_TEMPLATE/bug_report.yml`) or Discord; confirmed reports get a row here
and the GitHub labels `severity: *`, `area: *`, `beta-1`.

**Severity:** Critical = data loss, can't boot or install, security hole · High = advertised feature broken, no
workaround · Medium = broken with a workaround · Low = cosmetic / docs.
**Status:** Open → Fixed in source → Fixed in build `<id>` → **Verified** (retested in a built image) · Won't fix.
**Builds:** `beta1` = 2026-12-09 ISO · `r7` / `r8` = Public Beta 1 Repair 7 / 8 (2026-12-13; r8 is the published
pre-release) · `r8c` = Repair 8 compact (not published).

| ID | Sev | Area | Summary | Affects | Status | Owner |
|---|---|---|---|---|---|---|
| BUG-001 | High | security / build | Preinstalled security toolkit missing from the image | r7, r8, r8c | Fixed in Repair 9 | release |
| BUG-002 | High | docs | Tester guide step 1 describes a USB zip that isn't published | r8 | Fixed in source (docs) | QA |
| BUG-003 | Medium | live / report | Saving a problem report fails on a stick written in DD mode | r8 (expected) | Open: needs confirmation | QA |
| BUG-004 | Medium | docs | Known issues dated 2026-12-08, missing the 2026-12-12 findings | r8 | Fixed in source (docs) | QA |
| BUG-005 | Low | docs | CHANGELOG has no Repair 7 / 8 entries | r8 | Fixed in source (docs) | QA |
| BUG-006 | Medium | Wi-Fi | Saved Wi-Fi doesn't reconnect at boot when its adapter was unplugged | beta1+ | Open | systems |
| BUG-007 | Low | performance | 66 s to desktop in the live-ISO VM test is not a hardware-comparable number | r8 | Open: hardware number pending | performance (len-a9) |

---

### BUG-001 · Fixed in Repair 9

The Repair 9 manifest contains all 21 missing packages. Both QEMU feature probes passed. The following evidence describes earlier images.

- **Found:** 2026-12-14, QA review of `out/repair8-uefi.log` and `out/repair8.packages`.
- **Evidence:** The VM feature probe in the published Repair 8 image prints
  `TOOLKIT missing=[nmap john hashcat hydra aircrack-ng sqlmap nikto gobuster]` followed by
  `RESULT desktop=1 lock=ok report=ok features=fail`.
  - Compared with the 2026-12-09 Beta 1 manifest (`out/riven-desktop.packages`), Repair 7, 8 and 8-compact lack
    these packages: nmap, ncat, john, hashcat, hydra, aircrack-ng, sqlmap, nikto, gobuster, ffuf, whatweb,
    netdiscover, arp-scan, cewl, crunch, hashid, proxychains4 and socat.
  - Three everyday tools went with them: **zip**, **ethtool** and **wireless-tools**.
  - `packages/riven-desktop.list` (lines 287–307) still lists them, and DECISIONS.md says "Common security tools
    are preinstalled (owner request)".
  - The release notes and RIVEN_FEATURES describe them as preinstalled.
- **Cause (likely):** Repair 7 and 8 were repacked from an earlier staged workspace rather than built from
  `riven-desktop.list`. No decision recorded the removal.
- **Fix:** Rebuild from the current list. No source change is needed. Then confirm `grep -c '^nmap' out/<build>.packages`
  is 1 and the probe prints `FEATURES ok`. Until a new image is published, KNOWN-ISSUES says the tools install
  from Security Center → Security toolkit, with internet.
- **Repro:** Boot r8 → open a terminal → run `command -v nmap zip ethtool`. Nothing is printed.

### BUG-002 · High · Tester guide step 1 describes an unpublished USB zip

- **Evidence:** `beta/BETA-TESTER-GUIDE.md` §1 says to download `riven-1.0.0-public-beta1-usb.zip` from
  `TODO-download-link`. The published release is two ISO parts plus `SHA256SUMS.txt` (RELEASE.md).
- **Fix (2026-12-14):** §1 rewritten for the split ISO: join, verify, then write with Rufus in ISO image mode.
  Balena Etcher is offered as an alternative.

### BUG-003 · Medium · Report save on a DD-written stick

- **Evidence (from code):** `usr/bin/riven-save-report` remounts `/run/live/medium` read-write. A stick written
  in DD mode (balenaEtcher, Rufus "DD image", `dd`) holds a read-only ISO 9660 filesystem, so the save stops with
  "The USB stick is read-only."
- **Workaround in the docs:** Write the stick with Rufus in ISO image mode (FAT32, writable), or copy the
  report from `/tmp` to a second USB drive.
- **To confirm:** Run one QEMU test with the ISO attached as a raw USB disk, then select Save report.

### BUG-004 / BUG-005 · Docs out of date

KNOWN-ISSUES was last updated 2026-12-08 and didn't cover the 2026-12-12 repair-round findings: Move filling
the disk, Wi-Fi error mapping, Flameshot and the portal. CHANGELOG stops at repair6. Both were updated on 2026-12-14.

### BUG-006 · Medium · Wi-Fi autoconnect with an unplugged adapter

From `docs/maintenance/RIVEN_MAINTENANCE_LOG.md` (follow-ups): when the saved network is tied to a USB adapter
that isn't plugged in at boot, the network isn't joined automatically. Fixing it needs a root secret agent
(see the `riven-wifi` notes). Workaround: choose the network once in Quick Settings.

### BUG-007 · Low · Slow desktop start in the VM test (a VM number, not a hardware one)

The r8 UEFI log shows `DESKTOP shell s "ok …" after 66s`. Per the performance lead (2026-12-14), that figure isn't comparable to real hardware:

- It is counted from the probe's own start in the **live** session: account creation, plus every file read cold from
  squashfs on an emulated SATA DVD.
- `tests/lib/qemu.sh` falls back to TCG (full CPU emulation, llvmpipe) whenever `/dev/kvm` isn't writable, and the log
  doesn't record which accelerator was used.

**Installed-system VM baseline** (KVM, llvmpipe, 2.5 GB RAM): desktop ready **12.2 s** after kernel start. Systemd
userspace finished at 3.7 s, SDDM at 5.9 s and the shell at 6.9 s, with the first frame at 13.2 s
(`docs/maintenance/perf-2026-12-14-baseline.md`). The largest share is the shell's ~6 s to first frame under software
rendering; P10 targets it.

**Still needed:**
- the hardware number from the owner's PC: `systemd-analyze` and `~/.local/state/riven/session-timing.log`;
- ~~an `accel=` line in the desktop test log~~: done in source on 2026-12-14. `tests/desktop/qemu-desktop-test.sh` writes `accel.txt` next to `serial.log`; it hasn't run in a real test yet.
