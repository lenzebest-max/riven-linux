# RIVEN Linux 1.0 · Leviathan
## 1.0 Release Candidate 1 · x86-64

Release Candidate 1 is the last step before RIVEN 1.0: a friendlier Welcome, plainer settings, Bluetooth pairing, Desktop Studio with ready-made themes, and Firefox as the browser. The image contains 1,972 packages on Debian 13 with kernel 6.18.59-riven1.

This is a test image. Tested in virtual machines with UEFI and BIOS: this build starts, its desktop, lock screen and problem reports work, and a full installation on an empty disk passed, including going back to a snapshot. It has not been tried on a real PC yet, and installing it next to Windows was not tested for this build. Start in a VM or use a live USB. Back up your files before installation. Writing an image erases the selected USB drive.

### Download the full image

1. [Download Release Candidate 1](https://riven-iso.wisp-server-workers.workers.dev/riven-1.0.0-rc1-x86_64.iso) (3.81 GB).
2. Open [Verify your ISO](https://lenzebest-max.github.io/riven-linux/#download) and select your file. Stop if the checksum differs.
3. Back up your files and save your Windows recovery key. In [Rufus](https://rufus.ie/), select a spare 8 GB or larger USB and the ISO. **Writing erases the selected USB.** Choose GPT, UEFI and ISO image mode.
4. Restart, open the boot menu and choose the UEFI USB. Try the live desktop first. Check Wi-Fi, sound and graphics.
5. If you decide to install, open the installer and review the target disk before confirming. Stop if unsure. Back up first: every installation can go wrong.

For a terminal check, run `certutil -hashfile riven-1.0.0-rc1-x86_64.iso SHA256` on Windows, `sha256sum riven-1.0.0-rc1-x86_64.iso` on Linux or `shasum -a 256 riven-1.0.0-rc1-x86_64.iso` on macOS.

The ISO must be **3,807,645,696 bytes**. Its SHA-256 must match

~~~text
28f6f6b97824c653bafc5e0d0221e7ff4742ce2bbbc431f7f5a6516491abc2d2
~~~

If the checksum differs, stop and download the ISO again. This check verifies file integrity only. Byte-for-byte reproducibility has not been verified.

[Known issues](https://github.com/lenzebest-max/riven-linux/blob/main/beta/KNOWN-ISSUES.md) · [Development source](https://github.com/lenzebest-max/riven-linux)

The two numbered GitHub assets are parts of the same ISO. For a manual download, save both in one folder and run `copy /b riven-1.0.0-rc1.iso.001+riven-1.0.0-rc1.iso.002 riven-1.0.0-rc1-x86_64.iso` in Windows Command Prompt or `cat riven-1.0.0-rc1.iso.001 riven-1.0.0-rc1.iso.002 > riven-1.0.0-rc1-x86_64.iso` on Linux or macOS. Verify the combined file before use. The development source has not been confirmed as an exact match for this image.
