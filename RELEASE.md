# RIVEN Linux 1.0 · Leviathan
## Public Beta 1 · Repair 9 · x86-64

Repair 9 restores the missing utilities, including zip, and fixes permissions for the automatic updater. The updater requires a configured source and stays off in live sessions.

This is a test image. Both BIOS and UEFI desktop tests passed in QEMU, including feature, lock and report checks. Installation and real hardware remain untested on this build. Start in a VM or use a live USB. Back up your files before installation. Writing an image erases the selected USB drive.

### Download the full image

Download **both** parts and **SHA256SUMS.txt** from the release assets into one folder. The source archives contain code only. Each part is 1,904,795,648 bytes. Do not boot either part on its own.

**Windows** · Open Command Prompt in that folder and run

~~~bat
copy /b riven-repair9.iso.001+riven-repair9.iso.002 riven-1.0.0-public-beta1+repair9-x86_64.iso
certutil -hashfile riven-1.0.0-public-beta1+repair9-x86_64.iso SHA256
~~~

**Linux** · Run these commands in the download folder

~~~sh
cat riven-repair9.iso.001 riven-repair9.iso.002 > riven-1.0.0-public-beta1+repair9-x86_64.iso
sha256sum -c SHA256SUMS.txt
~~~

**macOS** · Use the same cat command and check with shasum -a 256 -c SHA256SUMS.txt.

The joined ISO must be **3,809,591,296 bytes**. Its SHA-256 must match

~~~text
ace75fea4f64b3c29076630c1a7b05c6ae4d7bc62110f5f55b3851f3011e9329
~~~

If the checksum differs, stop and download the parts again. This check verifies file integrity only. Byte-for-byte reproducibility has not been verified.

[Known issues](https://github.com/lenzebest-max/riven-linux/blob/main/beta/KNOWN-ISSUES.md) · [Source code](https://github.com/lenzebest-max/riven-linux)
