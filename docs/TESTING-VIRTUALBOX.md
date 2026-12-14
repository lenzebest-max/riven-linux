# Testing RIVEN 0.3 in VirtualBox (by hand)

ISO: `C:\Users\Example\Desktop\Riven linux\out\riven-0.3.0-rc1-x86_64.iso` (about 1.4 GB)
Written for VirtualBox 7.2. The automated tests (QEMU) cover BIOS, UEFI and encryption;
see CHECKLIST.md for what passed on this ISO.

## 1. Create the virtual machine

1. VirtualBox → **New**.
2. Name: `RIVEN 0.3` (do not use `RIVEN-test`; the automated tests use that one).
   ISO Image: pick the ISO above. Type **Linux**, Version **Debian (64-bit)**.
   Tick **Skip Unattended Installation**; otherwise VirtualBox tries to run its own Debian installer.
3. Hardware: Base Memory **4096 MB**, Processors **4**, tick **Enable EFI**.
4. Hard disk: **Create a virtual hard disk now**, **40 GB** (25 GB is the minimum).
5. Finish. Then select the VM → **Settings**:
   - Display → Screen: Video Memory **128 MB**, Graphics Controller **VMSVGA**, tick **Enable 3D Acceleration**.
   - System → Motherboard: Boot order **Optical** first, then **Hard Disk**.
   - Audio and Network: leave the defaults (NAT gives internet).

## 2. Start the live system

1. **Start**. The RIVEN boot menu appears (black, RIVEN logo, blue countdown bar) with
   **RIVEN**, **RIVEN · automatic sign-in** and **More options ›** (safe graphics, run from
   RAM, diagnostic boot and the automated-test entries).
2. Choose **RIVEN · automatic sign-in** with the arrow keys and Enter.
   (Plain **RIVEN** shows the login screen: user `riven`, no password, just press Enter.)
3. The first boot takes 1–2 minutes. You land on the RIVEN desktop with the dock at the bottom.

## 3. Install

1. Click **Install RIVEN**: the first icon in the dock, after the RIVEN button and Search.
2. Welcome → **Next**. Location → **Next**. Keyboard → pick your layout → **Next**.
3. Partitions: choose **Erase disk** (this is the empty virtual disk, so nothing is lost).
   File system: leave **btrfs**. Swap: leave **Swap to file**. Leave **Encrypt system** unticked
   (encryption is not tested yet; try it later in a second VM).
4. Users: your name, login name, computer name and password (twice).
   "Require strong passwords" rejects very simple passwords. Use something like `Blue-Lantern-42`, or untick it.
5. Summary: check that it says *Erase disk /dev/sda* and *Btrfs* → **Install** → **Install Now**.
6. Wait. On a normal PC with VirtualBox this takes about 5–15 minutes.
7. When it says it is finished, **don't restart yet**. First remove the ISO:
   VirtualBox menu **Devices → Optical Drives → Remove disk from virtual drive**
   (if it refuses, choose *Force Unmount*). Then tick *Restart now* → **Done**.

## 4. First start of the installed system

1. The boot menu shows **RIVEN GNU/Linux**, **UEFI Firmware Settings** and **RIVEN snapshots**; it starts by itself after 5 seconds.
2. The login screen appears. Enter your password.
3. You should see the RIVEN desktop.

## 5. Things to try

**Recovery (snapshots)**: Settings (gear in the dock) → **Backup & recovery**.
- **Create snapshot** with a name, e.g. *before test*. It appears in the list.
- Software changes make snapshots automatically: open Terminal and run `sudo apt install --reinstall nano`.
  Back in Backup & recovery, two new entries appear (*pre* and *post*).

**Rollback**:
1. Create a snapshot *before test*.
2. Make a visible system change, e.g. in Terminal: `sudo touch /etc/i-was-here`.
3. Also make a personal file: `echo hello > ~/keep-me.txt`.
4. In Backup & recovery, **Restore** the *before test* snapshot, confirm, restart.
5. After restart: `ls /etc/i-was-here` should say *No such file* (system rolled back),
   and `cat ~/keep-me.txt` should still say *hello* (personal files are never touched).
6. Undo is possible: Backup & recovery → *Saved systems* → undo the restore.

**Lock screen**: press Windows+L. The RIVEN lock screen appears; type your password and
press Enter. (In the live session the user has no password: press Enter twice.)

**Diagnostic report**: open the launcher, type *diagnostic* and start **Diagnostic Report**
(or run `riven-report` in Terminal). It asks for your password for the system log, shows
what it collected and saves one file in your home folder. Nothing is sent anywhere.

**Boot a snapshot without restoring**: restart, choose **RIVEN snapshots** in the boot menu, pick one.
It starts that older state temporarily; nothing is changed until you restore it.

## 6. Known cosmetic issues (not bugs in function)

- Installer: the welcome title is too large; the installer shows a generic "W" icon in the dock;
  the labels under the partition bars are dark on dark.
- Boot menu: the countdown bar is thicker than intended.

## 7. If something goes wrong

Note the step, take a screenshot (VirtualBox: **View → Take Screenshot**, or Host+E) and send it.
Useful extra details: did it freeze, show an error, or go back to a menu?
If the installed system doesn't start, try the boot menu → **RIVEN snapshots** → *RIVEN installed*.
