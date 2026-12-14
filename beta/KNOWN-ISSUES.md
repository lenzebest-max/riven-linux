# RIVEN 1.0 Public Beta 1 (Leviathan): known issues

Last updated: 2026-12-14, for **Public Beta 1 · Repair 8** (the image on the
[GitHub release](https://github.com/lenzebest-max/riven-linux/releases/tag/v1.0.0-public-beta1-repair8)). This list is deliberately honest. If you hit something that isn't here,
please [report it on GitHub](https://github.com/lenzebest-max/riven-linux/issues/new/choose) or in the
[RIVEN Discord](https://discord.gg/FTH93XWmbb) (see [BETA-TESTER-GUIDE.md](BETA-TESTER-GUIDE.md), steps 6 and 10).

## How much has been tested

- **Every build is tested in virtual machines.** Each build is started automatically in a virtual
  PC and its features are checked from inside the running system.
- **Real-PC testing has only just started.** So far RIVEN has been run from a USB stick on one real
  PC (AMD Ryzen, NVIDIA RTX 5060 Ti, Realtek Wi-Fi, ultrawide monitor). Problems found there were
  fixed, but **those fixes have not yet been proven on real hardware**. Public Beta 1 is how we find out.
- **One real install next to Windows so far** (the owner's PC, 2026-12-09, Public Beta 1). It installed
  and both systems start. The first days on it found the disk-space and Wi-Fi problems listed below,
  which were fixed for Repair 6 and later; those fixes are proven in a copy of that install running in a
  virtual machine, **not yet on the PC itself**. No install of Repair 8 itself has been tested yet: that test is scheduled before the beta weekend.
- **The Repair 8 automated test reached the desktop** and passed the lock-screen and report checks; its
  feature check failed because of the missing security tools (first row below).

## New in Repair 8 (read these first)

| Issue | What to do |
|---|---|
| **The security tools aren't preinstalled in Repair 8.** nmap, John the Ripper, hashcat, Hydra, aircrack-ng, sqlmap, Nikto, Gobuster, ffuf and a few others were left out of this image by mistake, and so were `zip`, `ethtool` and `wireless-tools`. This is the "feature check" the automated test flagged. Cyber Lab's practice missions, ClamAV, YARA, Wireshark and tcpdump are included. | Install the missing tools from **Control Center → Security toolkit** (internet needed), or with `sudo apt install nmap zip`. The next image will include them again. |
| **Saving a report fails on a read-only stick.** A stick written with balenaEtcher or Rufus's "DD image" mode can't be written to, so **Save report to USB stick** says "The USB stick is read-only". | Write the stick with Rufus in **ISO Image mode** (guide, step 1), or follow the workaround in guide step 6. |
| **The image comes in two parts.** GitHub can't host one 3.6 GB file. | Join them before writing the stick, and check the result ([RELEASE.md](../RELEASE.md)). Neither part boots on its own. |
| **The Windows helper `Get ready for RIVEN (Windows).cmd` isn't in the ISO.** | Do its three checks by hand (guide, step 2). |
| **Installed systems: RIVEN Move could fill the disk** (found on the first real install, fixed in Repair 6 and later): Move now checks space first, stops before the disk is full, can link big Windows folders instead of copying them, and RIVEN warns when space runs low. | Give RIVEN at least 40 GB (80 GB is comfortable), and prefer **link** over copy for big folders. |

## Installing

| Issue | What to do |
|---|---|
| **The Windows drive needs enough free space.** "Next to Windows" leaves Windows everything it uses plus 10 %, and RIVEN needs 27 GB more. On a nearly full drive this can't work. Before this beta, the installer still offered a split and then failed at "resize partition" (and its size slider stuttered). Now it checks first and explains. | Free up space or shrink C: in Windows' Disk Management, then choose "Replace one part of the disk" → Free Space. Guide, step 7. |
| **Fast Startup** leaves the Windows drive "half asleep", so RIVEN can't resize it or read it. | Run `Get ready for RIVEN (Windows).cmd` on the stick, or `powercfg /h off` as administrator. The installer checks this too. |
| **BitLocker / Device encryption**: the installer can't make room on an encrypted Windows drive, and RIVEN Move can't read it. | Turn encryption off in Windows first (Settings → Privacy & security → Device encryption) and wait until it says "Fully decrypted". |
| **Encrypted RIVEN installs** ("Lock with a password" in the installer) haven't been re-tested in this beta. | Leave it unticked for Public Beta 1 unless you're happy to test it. |
| **No uninstall guide yet.** Removing RIVEN from a dual-boot PC needs a few careful steps. | Ask us before deleting partitions. A guide will come with a later beta. |

## Starting up

| Issue | What to do |
|---|---|
| **Secure Boot must be off.** RIVEN's start-up files aren't signed with a key Microsoft accepts yet. | Turn Secure Boot off in the PC's firmware settings (guide, step 3). On PCs with BitLocker, have the recovery key ready: changing Secure Boot can make Windows ask for it once. |
| **The beta USB stick starts on UEFI PCs only** (not on old "legacy BIOS" PCs). Macs aren't supported. | — |
| **The live session uses a US keyboard layout** and UTC time until you install. | The installer asks for your layout and time zone. |

## Hardware

| Issue | What to do |
|---|---|
| **A saved Wi-Fi network isn't joined at start-up if it was set up with a USB adapter that's now unplugged.** | Pick the network once in Quick Settings (`Win`+`A`). |
| **Wi-Fi on some Realtek cards** (seen on an RTL8851BE card and a TP-Link USB adapter with RTL8821AU) didn't connect. Public Beta 1 contains several fixes (correct country rules, power saving off, better connection handling with clear error messages), but they're **not yet proven**. | Keep a network cable or phone USB tethering ready. Please save a report after a failed attempt: it now records the connection attempt. |
| **NVIDIA graphics:** RIVEN includes NVIDIA's open driver, which supports **RTX 20-series / GTX 16-series and newer**. It has not yet been confirmed working on a real NVIDIA PC. Older NVIDIA cards get a basic, slower picture. | If the screen stays black, use **More options → RIVEN · safe graphics** in the start menu, and report it. |
| **Printing and scanning** are included but haven't been tried with a real printer or scanner. | Please tell us if yours works. |

## Apps and features

| Issue | What to do |
|---|---|
| **RIVEN's own update server isn't online yet.** Debian's updates and security fixes arrive normally through Update Center; RIVEN's own packages can't be updated in place yet. | Later betas will be a fresh download. |
| **Not yet seen on real hardware:** Cyber Lab (installing tools, practice targets, the success animation), the Leviathan buddy (clicking it) and the Konami code splash, Chess finding its computer opponent, app icons in Alt+Tab, snow settling on windows, the dock "hop", the smoother animation clock, LibreWolf's custom defaults, File Explorer's first-run defaults. | Tell us if any of these misbehave. |
| **Windows programs** run through Wine: many work, some don't. **Games** with some kinds of anti-cheat don't run on Linux at all. | Check a game on [ProtonDB](https://www.protondb.com) first. |
| **Installing big apps in the live session** (such as Steam) uses memory and is lost when you shut down. | Try big apps on an installed RIVEN. |
| **RIVEN Move over the network** isn't encrypted between the two computers (it stays inside your home network). | Use it at home, not on public Wi-Fi. |
| **The weather on the desktop** needs a place added in the Weather app and an internet connection; place search fails without internet. | Connect first, then add a place. |

## Reports and privacy

- On the **live USB stick only**, RIVEN saves a problem report onto the stick by itself (2 minutes
  after the desktop appears, and when the installer closes). It is never sent anywhere. The
  installed system doesn't do this.
- The full system report has personal details removed, but the quick-facts file and the screenshot
  in the same folder can show your Wi-Fi network's name or what was on screen. Look before you share.
