# RIVEN Linux 1.0 · Leviathan
## Public Beta 1 · Repair 8 · x86-64

This is a test image. The UEFI test reached the desktop and passed the lock and report checks. A feature check failed. Start in a VM or use a live USB. Back up your files before installation. Writing an image erases the selected USB drive.

### Download the full image

Download **both** parts and **SHA256SUMS.txt** from the release assets into one folder. The source archives contain code only. Each part is 1,783,114,752 bytes. Do not boot either part on its own.

**Windows** · Open Command Prompt in that folder and run

~~~bat
copy /b riven-repair8.iso.001+riven-repair8.iso.002 riven-1.0.0-public-beta1+repair8-x86_64.iso
certutil -hashfile riven-1.0.0-public-beta1+repair8-x86_64.iso SHA256
~~~

**Linux** · Run these commands in the download folder

~~~sh
cat riven-repair8.iso.001 riven-repair8.iso.002 > riven-1.0.0-public-beta1+repair8-x86_64.iso
sha256sum -c SHA256SUMS.txt
~~~

**macOS** · Use the same cat command and check with shasum -a 256 -c SHA256SUMS.txt.

The joined ISO must be **3,566,229,504 bytes**. Its SHA-256 must match

~~~text
6acc1d1bae13f50c49b7385830b2e6f0e284fb1159fcbb32d414497553c71209
~~~

If the checksum differs, stop and download the parts again. This check verifies file integrity only. The source snapshot includes current edits and has not been reproduced byte for byte against this prebuilt ISO.

[Known issues](https://github.com/lenzebest-max/riven-linux/blob/main/beta/KNOWN-ISSUES.md) · [Source code](https://github.com/lenzebest-max/riven-linux)
