# RIVEN Linux 1.0 · Leviathan
## Public Beta 1 · Repair 12 · x86-64

Repair 12 updates LibreWolf to 162.0.1 and includes newer Wi-Fi and media packages. The image contains 1,985 packages on Debian 13 with kernel 6.18.59-riven1.

This is a test image. The ISO passed its SHA-256 check. VM boot, installation and physical hardware results are unconfirmed for Repair 12. Start in a VM or use a live USB. Back up your files before installation. Writing an image erases the selected USB drive.

### Download the full image

1. [Download Repair 12](https://riven-iso.wisp-server-workers.workers.dev/riven-1.0.0-public-beta1+repair12-x86_64.iso) (3.82 GB).
2. Open [Verify your ISO](https://lenzebest-max.github.io/riven-linux/#beta) and select your file. Stop if the checksum differs.
3. Back up your files and save your Windows recovery key. In [Rufus](https://rufus.ie/), select a spare 8 GB or larger USB and the ISO. **Writing erases the selected USB.** Choose GPT, UEFI and ISO image mode.
4. Restart, open the boot menu and choose the UEFI USB. Try the live desktop first. Check Wi-Fi, sound and graphics.
5. If you decide to install, open the installer and review the target disk before confirming. Stop if unsure. Installation is unconfirmed for Repair 12.

For a terminal check, run `certutil -hashfile riven-1.0.0-public-beta1+repair12-x86_64.iso SHA256` on Windows, `sha256sum riven-1.0.0-public-beta1+repair12-x86_64.iso` on Linux or `shasum -a 256 riven-1.0.0-public-beta1+repair12-x86_64.iso` on macOS.

The ISO must be **3,819,173,888 bytes**. Its SHA-256 must match

~~~text
6d4c169271a357f548b055a473e1cd8782c012856286afe702badc1a1926e7a8
~~~

If the checksum differs, stop and download the ISO again. This check verifies file integrity only. Byte-for-byte reproducibility has not been verified.

[Known issues](https://github.com/lenzebest-max/riven-linux/blob/main/beta/KNOWN-ISSUES.md) · [Development source](https://github.com/lenzebest-max/riven-linux)

The two numbered GitHub assets are parts of the same ISO. For a manual download, save both in one folder and run `copy /b riven-repair12.iso.001+riven-repair12.iso.002 riven-1.0.0-public-beta1+repair12-x86_64.iso` in Windows Command Prompt or `cat riven-repair12.iso.001 riven-repair12.iso.002 > riven-1.0.0-public-beta1+repair12-x86_64.iso` on Linux or macOS. Verify the combined file before use. The development source has not been confirmed as an exact match for this image.
