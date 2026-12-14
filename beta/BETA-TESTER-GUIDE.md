# RIVEN 1.0 Public Beta 1 (Leviathan): tester guide

Thank you for testing RIVEN. This guide takes about **30 minutes** for a "just look" test and about
**an hour** if you also try installing next to Windows.

The most useful thing you can send back is a **problem report from the USB stick** (step 6) plus
your answers to the feedback form. Problems are what we're looking for, so please don't hold back.

> **Two promises.** Running RIVEN from the USB stick changes nothing on your computer: Windows
> and your files stay exactly as they are. And nothing is ever sent anywhere by itself: reports are
> saved onto the stick, and you decide whether to share them.

---

## 0. Before you start

**You need**
- A 64-bit Windows PC (desktop or laptop) that starts in **UEFI** mode. Nearly every PC from the
  last ten years does. Macs and very old PCs aren't supported in Public Beta 1.
- A **USB stick of 8 to 32 GB** whose contents you don't need (it will be erased).
  Bigger sticks work too, but need one extra tool (see step 1).
- About **8 GB of memory (RAM)** is ideal. RIVEN runs with less, but the live session keeps
  everything in memory.
- Internet for downloading. A network cable or your phone (USB tethering) is handy in case Wi-Fi
  doesn't work in RIVEN.

**Safety first (please read)**
1. **Back up anything important** before installing. Just trying RIVEN from the stick is safe, but
   any installation of any system carries some risk, and this is a beta.
2. **BitLocker / Device encryption:** many Windows 11 laptops have it switched on without you
   knowing. Before you change any setting in step 3, **write down your BitLocker recovery key**:
   go to <https://aka.ms/myrecoverykey> on another device and sign in with the Microsoft account
   used on this PC. Windows may ask for this key once after you change Secure Boot.
3. **Fast Startup must be off** if you want to install RIVEN or let it read your Windows files.
   The helper on the stick does this for you (step 2).
4. **A nearly full Windows drive can't be shared.** To install next to Windows you need at least
   40 GB free on drive C: (80 GB or more is comfortable), and more if Windows itself is very full.
   Step 7 explains.

---

## 1. Download, check and write the RIVEN USB stick (on Windows)

> **Just want a quick look first?** Run the ISO in a virtual machine instead of a USB stick: see
> [docs/TESTING-VIRTUALBOX.md](../docs/TESTING-VIRTUALBOX.md). Nothing on your PC changes. Real-PC
> tests (Wi-Fi, graphics, sound, sleep) are the most valuable, though.

**Download** (Public Beta 1 · Repair 9, about 3.81 GB in total) from the
[GitHub release](https://github.com/lenzebest-max/riven-linux/releases/tag/v1.0.0-public-beta1-repair9):

1. Save **`riven-repair9.iso.001`**, **`riven-repair9.iso.002`** and **`SHA256SUMS.txt`** into one folder,
   for example `Downloads`. Neither part starts a PC on its own.
2. Join the two parts into the ISO. Either:
   - use the **Join and verify** button on the [website](https://lenzebest-max.github.io/riven-linux/#beta)
     (Chrome or Edge; it builds and checks the ISO on your PC), or
   - open **Command Prompt** in that folder (type `cmd` in File Explorer's address bar) and run

     ```bat
     copy /b riven-repair9.iso.001+riven-repair9.iso.002 riven-1.0.0-public-beta1+repair9-x86_64.iso
     certutil -hashfile riven-1.0.0-public-beta1+repair9-x86_64.iso SHA256
     ```

3. The ISO must be **3,809,591,296 bytes** and the code `certutil` prints must be
   `ace75fea4f64b3c29076630c1a7b05c6ae4d7bc62110f5f55b3851f3011e9329`. If it differs, download the parts again.
   Full instructions for Linux and macOS: [RELEASE.md](../RELEASE.md).

**Write the stick with Rufus** (<https://rufus.ie>, the portable version needs no install):

1. Plug in the USB stick (8 GB or more). **Everything on it will be erased.**
2. In Rufus: **Device** = your stick, **Boot selection** = the RIVEN ISO, **Partition scheme** = **GPT**,
   **Target system** = **UEFI (non CSM)**, **Volume label** = `RIVEN`. Click **START**.
3. When Rufus asks how to write the image, choose **"Write in ISO Image mode (Recommended)"**.
   This keeps the stick readable in Windows, which is how RIVEN saves its problem reports onto it (step 6).
   If Rufus offers to download extra GRUB files, say **Yes**.
4. Wait for **READY**, then eject the stick.

*Other tools (balenaEtcher, "DD image" mode, `dd`) also make a working stick, but it becomes read-only,
so step 6 can't save reports onto it.* In that case save the report to a second USB drive instead (step 6).

## 2. Get Windows ready (2 minutes)

Only needed if you want to **install** RIVEN or let it **read your Windows files**. Just trying RIVEN from
the stick doesn't need any of this.

1. **Turn off Fast Startup:** Start → type **cmd** → right-click **Command Prompt** → **Run as administrator**,
   then run `powercfg /h off`. Windows then starts a few seconds slower, nothing else. Undo it later with
   `powercfg /h on`.
2. **Check BitLocker / Device encryption:** Settings → Privacy & security → **Device encryption**
   (or Control Panel → BitLocker). If it's on, write down your recovery key (see "Safety first").
3. **Check free space** on drive C: in File Explorer → This PC (see step 7 for how much you need).
4. **Moving browser passwords?** Chrome and Edge can export them: Settings → Passwords → Export. Keep that file private
   and delete it after RIVEN Move has imported it.

Nothing is deleted and nothing is sent anywhere. *(A helper that does these checks for you,
`Get ready for RIVEN (Windows).cmd`, comes back with a later build; it isn't inside the Repair 9 ISO.)*

## 3. Turn off Secure Boot (most PCs)

RIVEN isn't signed for Secure Boot yet, so the stick won't start while Secure Boot is on.

1. Have your **BitLocker recovery key** ready (see "Safety first").
2. In Windows: **Settings → System → Recovery → Advanced startup → Restart now**.
3. Choose **Troubleshoot → Advanced options → UEFI Firmware Settings → Restart**.
4. In the firmware setup, find **Secure Boot** (usually under *Boot*, *Security* or
   *Authentication*) and set it to **Disabled**. Save and exit (often **F10**).

You can turn it back on after testing; Windows works either way. (If you install RIVEN, it needs
Secure Boot to stay off for now.)

## 4. Start RIVEN from the stick

Plug the stick in, then use **one** of these:

**A. From Windows (works on most PCs):** Settings → System → Recovery → **Advanced startup →
Restart now** → **Use a device** → pick the USB stick (often called "EFI USB Device" or the stick's
brand name).

**B. With the boot menu key:** shut down fully, press the power button, and immediately tap the
key for your brand until a menu appears. Pick the entry starting with **UEFI:** and your stick's name.

| Brand | Boot menu key |
|---|---|
| ASUS | F8 (desktops), Esc (laptops) |
| Acer | F12 (may first need "F12 Boot Menu" enabled in setup, F2) |
| ASRock | F11 |
| Dell, Alienware | F12 |
| Gigabyte / AORUS | F12 |
| HP | Esc, then F9 |
| Lenovo | F12 (some IdeaPads: the small "Novo" pinhole button) |
| MSI | F11 |
| Microsoft Surface | hold **Volume down**, press and release Power |
| Toshiba / Dynabook | F12 |
| Framework | F12 |
| Intel NUC | F10 |

If your brand isn't listed or the key doesn't work, use method A.

**Then:**
- The RIVEN menu appears; choose **RIVEN** (or wait a few seconds).
- **Black screen for more than 2 minutes?** Hold the power button to switch off, start again, and
  choose **More options → RIVEN · safe graphics**. Please note this in your feedback.
- RIVEN signs you in automatically. If the lock screen ever appears, just press **Enter**
  (the live session has no password).
- The installer may open by itself. If you're only trying RIVEN, close it.
- The keyboard is set to **US English** in the live session (some symbols may be in different
  places). The installer lets you pick your own layout.

## 5. Try it, and tick off what works

Write down **yes / no / didn't try** for each line, plus anything surprising. Screenshots are
welcome (`Win`+`Shift`+`S`, then save onto the stick).

**Start-up and screen**
- [ ] The RIVEN boot animation and then the desktop appeared.
- [ ] The picture is sharp and fills the screen (right resolution). Animations feel smooth.
- [ ] More than one monitor: all of them show something sensible.
- [ ] Control Center (gear icon) → System: note what it says for the **graphics** device.

**Wi-Fi and network**
- [ ] Quick Settings (`Win`+`A`) or the network icon: Wi-Fi networks are listed.
- [ ] Connecting to your Wi-Fi works. If it fails, what message did it show?
- [ ] A network cable works (if you have one). Bluetooth devices are found (if you have any).

**Sound**
- [ ] Sound plays through speakers / headphones. Volume keys work.
- [ ] Microphone and webcam work (try the **Camera** app).

**Everyday use**
- [ ] The browser (LibreWolf) opens web pages.
- [ ] `Win` opens search; typing an app name finds it. `Win`+`V`, `Win`+`.`, `Win`+`Shift`+`S` work.
- [ ] File Explorer opens; your Windows drive is visible (read-only in the live session).
- [ ] The Store opens and lists apps (needs internet). Installing a small app works.
- [ ] Printer found (if you have one).
- [ ] Laptops: battery level shown; brightness keys and touchpad work; closing the lid and
      opening it again brings you back.

**Graphics and games**
- [ ] A classic game (Solitaire, Minesweeper, Chess…) runs smoothly.
- [ ] Gaming Center opens. *(Installing Steam in the live session uses lots of memory, so only
      try it with 16 GB of RAM or more; it's gone after a restart.)*
- [ ] NVIDIA cards: is the picture smooth? (The report says whether NVIDIA's driver loaded.)

**Fun and extras (optional)**
- [ ] Cyber Lab opens and a mission starts.
- [ ] Control Center → Add-ons: switching a few on and off works.

**Shutting down**
- [ ] Launcher → power → **Shut down** works. With the stick removed, Windows starts as before.

## 6. Save a problem report onto the stick

RIVEN saves a report **by itself** about 2 minutes after the desktop appears and whenever the
installer closes. To save one at any other moment (for example right after something went wrong):

- Open the launcher (`Win`), type **report**, and open **Save report to USB stick**.
- A notice says **"Report saved on the USB stick"** (folder `riven-reports`).

*Stick written in DD mode (read-only)?* The save stops with "The USB stick is read-only." Plug in a second
USB drive, open **Terminal** and run `riven-report --yes --output ~/riven-reports`, then copy the
`riven-reports` folder from your Home folder onto that drive in File Explorer before you shut down
(the live session forgets everything at shutdown).

Back in Windows, open the stick: the **`riven-reports`** folder holds:

| File | What it is |
|---|---|
| `quick-….txt` | quick facts: graphics driver, Wi-Fi state and connection attempts, Windows drive state |
| `screen-….png` | a screenshot of what was on your screen at that moment |
| `installer-….log` | the installer's log, if you ran it (it never contains your password) |
| `riven-report-…` | the full system report, with names, addresses and serial numbers removed |

**Before you send it, have a quick look:** the screenshot and the Wi-Fi part of `quick-….txt` can
show things like your Wi-Fi network's name. Delete or blank out anything you don't want to share.

**Send it:** zip the `riven-reports` folder (right-click → *Send to → Compressed (zipped) folder*)
and attach it to a [GitHub bug report](https://github.com/lenzebest-max/riven-linux/issues/new/choose).
If it contains anything you'd rather not post publicly, open a private ticket in the
[RIVEN Discord](https://discord.gg/FTH93XWmbb) (#get-support) instead.

## 7. Optional: install next to Windows

Only do this on a PC whose important files are **backed up**, and only after the live test went well.

1. **Make room in Windows if needed.** "Next to Windows" lets Windows keep everything it uses
   plus 10 %, and RIVEN needs at least 27 GB on top. So the free space needed grows with how full
   Windows is: Windows uses 300 GB → you need about 57 GB free; Windows uses 1.5 TB → about
   177 GB free. If there isn't enough, RIVEN's installer stops and explains. Either free up space,
   or shrink drive C: yourself:
   Start → type **"Create and format hard disk partitions"** (Disk Management) → right-click **C:**
   → **Shrink Volume** → enter at least **81920** MB (80 GB) → **Shrink**. Leave the new
   "Unallocated" space empty.
2. Make sure **Fast Startup is off** (step 2) and, for the easiest install, **BitLocker / Device
   encryption is off** (Settings → Privacy & security → Device encryption). The installer can't
   make room on an encrypted drive.
3. Start RIVEN from the stick and open **Install RIVEN** on the desktop.
4. On the **Disk** page:
   - **"Next to Windows (recommended)"**: drag the divider to choose how much space RIVEN gets
     (40 GB minimum, 80 GB or more is comfortable).
   - If you already made unallocated space in step 1: choose **"Replace one part of the disk"**,
     then click the **Free Space** block.
   - **Never** choose "Use the whole disk" unless you want Windows and all its files gone.
5. Fill in your name and password, check the summary, and install. Restart and take the stick out
   when it says so.
6. From now on a menu appears at every start: **RIVEN** or **Windows Boot Manager** (arrow keys +
   Enter within 3 seconds; if you do nothing, RIVEN starts).

Please tell us: did the install finish? Does **Windows still start** from that menu? Does RIVEN
start? Any error message (a photo is fine)?

## 8. Optional: try RIVEN Move

- **Installed next to Windows:** the first time RIVEN starts, **Welcome** says Windows is on this
  computer and offers **Move everything**. Later: Control Center → **RIVEN Move**.
- **From another computer** (Windows, Mac or Linux): RIVEN Move shows an address and a code. Open
  that address in the old computer's browser, click **Download for Windows** (or Mac / Linux) and
  double-click the file. Use this at home only, not on public Wi-Fi (the copy travels unencrypted
  inside your home network).

**Watch the disk space.** RIVEN Move checks free space first and stops before the disk is full, and it can
link big Windows folders instead of copying them. On a small RIVEN partition (under 60 GB) choose
**link** rather than copy for large folders.

Check: did your files arrive (in folders like Documents, Pictures)? Browser bookmarks and
passwords? Files are never overwritten: if a name already exists, the copy is kept as
"name (from Windows)".

## 9. Going back

- **Live test:** Shut down, remove the stick, start the PC. Windows starts as before. You can turn
  Secure Boot back on if you like.
- **Installed:** pick **Windows Boot Manager** in the start-up menu. *(A step-by-step guide to
  removing RIVEN again will come with a later beta. Until then, ask us before deleting anything.)*

## 10. Tell us

- **Something broke:** a [bug report](https://github.com/lenzebest-max/riven-linux/issues/new?template=bug_report.yml)
  with the `riven-reports` zip attached.
- **Your overall verdict:** the [beta feedback form](https://github.com/lenzebest-max/riven-linux/issues/new?template=beta_feedback.yml)
  (5 minutes; it covers your PC, what worked, and ratings). Speed numbers go in the
  [performance report](https://github.com/lenzebest-max/riven-linux/issues/new?template=performance_report.yml).
- **Questions while testing:** the [RIVEN Discord](https://discord.gg/FTH93XWmbb).
Thank you. Every report, even "it didn't start at all", makes RIVEN better.
