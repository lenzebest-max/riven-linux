# RIVEN Linux 1.0 · Leviathan
## Public Beta 1 · Repair 9 · x86-64

Repair 9 restores the missing utilities, including zip, and fixes permissions for the automatic updater. The updater requires a configured source and stays off in live sessions.

This is a test image. Both BIOS and UEFI desktop tests passed in QEMU, including feature, lock and report checks. Installation and real hardware remain untested on this build. Start in a VM or use a live USB. Back up your files before installation. Writing an image erases the selected USB drive.

### Download the full image

1. [Download Repair 9](https://riven-iso.wisp-server-workers.workers.dev/riven-1.0.0-public-beta1+repair9-x86_64.iso) (3.81 GB).
2. Open [Verify your ISO](https://lenzebest-max.github.io/riven-linux/#beta) and select your file. Stop if the checksum differs.
3. Back up your files and save your Windows recovery key. In [Rufus](https://rufus.ie/), select a spare 8 GB or larger USB and the ISO. **Writing erases the selected USB.** Choose GPT, UEFI and ISO image mode.
4. Restart, open the boot menu and choose the UEFI USB. Try the live desktop first. Check Wi-Fi, sound and graphics.
5. If you decide to install, open the installer and review the target disk before confirming. Stop if unsure. Repair 9 installation remains untested.

For a terminal check, run `certutil -hashfile riven-1.0.0-public-beta1+repair9-x86_64.iso SHA256` on Windows, `sha256sum riven-1.0.0-public-beta1+repair9-x86_64.iso` on Linux or `shasum -a 256 riven-1.0.0-public-beta1+repair9-x86_64.iso` on macOS.

The ISO must be **3,809,591,296 bytes**. Its SHA-256 must match

~~~text
ace75fea4f64b3c29076630c1a7b05c6ae4d7bc62110f5f55b3851f3011e9329
~~~

If the checksum differs, stop and download the ISO again. This check verifies file integrity only. Byte-for-byte reproducibility has not been verified.

[Known issues](https://github.com/lenzebest-max/riven-linux/blob/main/beta/KNOWN-ISSUES.md) · [Source code](https://github.com/lenzebest-max/riven-linux)
