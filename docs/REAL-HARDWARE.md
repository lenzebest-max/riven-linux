# Booting RIVEN 0.3 on real hardware (USB, live session only)

This is the first time RIVEN runs on a physical PC. The goal is to **look, not install**: the
live session runs from the USB stick and RAM and **does not change any disk in the computer**.
Do **not** click "Install RIVEN" on your main PC; the installer is for virtual machines and
spare disks until real-hardware installs have been tested.

Time needed: about 30 minutes. You need:
- a USB stick of **4 GB or more** that may be erased (everything on it is deleted);
- optional but useful: a **second USB stick** (any size, FAT32/exFAT, contents kept) to
  carry the diagnostic report back to Windows;
- the ISO: `C:\Users\Example\Desktop\Riven linux\out\riven-0.3.0-rc1-x86_64.iso`.

## Your PC (read from Windows on 2026-11-07)

| | | What it means for RIVEN 0.3 |
|---|---|---|
| Motherboard | ASRock B850M-C, UEFI (AMI) | boot menu key **F11**, firmware setup **F2** or **Del** |
| Secure Boot | **off** (Windows reports `UEFISecureBootEnabled = 0`) | nothing to change. RIVEN is not signed for Secure Boot yet; if you turn it on later, RIVEN will not start until it is off again |
| Graphics | NVIDIA GeForce RTX 5060 Ti + AMD Radeon (CPU graphics) | see "Graphics" below |
| Network | Realtek PCIe Gigabit Ethernet; Realtek 8851BE Wi-Fi 6; TP-Link USB Wi-Fi; Bluetooth | see "What to check" |

BitLocker: Windows did not let a normal program read its state. Because you are **not**
changing Secure Boot or other firmware security settings, booting from USB does not
trigger BitLocker recovery. If you ever change those settings, have your recovery key
ready (https://aka.ms/myrecoverykey).

### Graphics

Checked in the 0.3.0-rc1 image (2026-11-08):

- **NVIDIA RTX 5060 Ti:** RIVEN's kernel driver for NVIDIA cards (nouveau, kernel 6.18)
  knows the RTX 50 series, but it needs NVIDIA's firmware files, and the package that
  contains them (`firmware-nvidia-graphics`) is **not in this image**. Expected result if the
  monitor is plugged into the graphics card: the screen works through the firmware's basic
  display mode (correct picture, but no graphics acceleration, so animations are slow and
  the resolution may be limited). This is still a useful test; please note what you see.
- **AMD Radeon graphics in the CPU:** fully supported (amdgpu, firmware included). If your
  monitor can be plugged into the **motherboard's** video output and the firmware setup has
  integrated graphics enabled, RIVEN runs with full acceleration there. Optional.
- Games on the NVIDIA card need NVIDIA's own driver; that is planned work (Gaming, 0.6).
- **Wi-Fi (Realtek 8851BE):** driver and firmware are included. **Ethernet** (Realtek) too.

## 1. Check the ISO (Windows, PowerShell)

```powershell
Get-FileHash "C:\Users\Example\Desktop\Riven linux\out\riven-0.3.0-rc1-x86_64.iso" -Algorithm SHA256
```

The hash must be exactly:

```
9cb73ad393614109bb8ee1b745445223f995dee5d2203eac9709c2ca0f0e8a70
```

(Compare it with `out\riven-0.3.0-rc1-x86_64.iso.sha256`; if the ISO is rebuilt, that file
has the new value.)

If it differs, the file is damaged: do not use it.

## 2. Write the USB stick with Rufus

1. Download **Rufus** from https://rufus.ie (the "Portable" version needs no installation).
2. Plug in the USB stick. In Rufus: **Device** = your USB stick (check the name and size
   twice: everything on it is erased), **Boot selection** = **SELECT** → the RIVEN ISO.
3. Click **START**. Rufus says *"ISOHybrid image detected"*: choose
   **Write in DD Image mode** → OK. Confirm that the stick will be erased.
4. Wait for **READY**, then close Rufus. Windows may say it cannot read the stick: that is
   normal for a Linux stick, do not format it.

## 3. Boot from the stick

1. Shut down Windows completely (Start → Power → **Shut down**; not Restart, not Sleep).
2. Leave the USB stick plugged in (use a USB port on the back of the PC if possible).
3. Press the power button and immediately tap **F11** repeatedly until the boot menu appears.
4. Choose the entry that starts with **UEFI:** and names your USB stick.
5. The RIVEN boot menu appears. Choose **RIVEN** (or wait 5 seconds).
   - If the screen stays black for more than 2 minutes, hold the power button to switch
     off, start again, and choose **More options › RIVEN · safe graphics**.
6. The RIVEN login screen appears with the user **riven**: press **Enter** (no password).

## 4. What to check (write down yes / no for each)

1. Did the RIVEN boot animation (ring and dots) appear? Did the login screen appear?
2. After Enter: does the desktop appear (dock at the bottom, clock and cards on the right)?
3. Mouse and keyboard work? Screen resolution looks right (sharp, fills the screen)?
4. Network: click the network icon in the dock (or Windows key + A). Ethernet connected?
   Can you see Wi-Fi networks? (Connecting is optional.)
5. Sound: in Quick settings, is an output device shown? (Volume can stay low.)
6. Open **Firefox** from the dock: does a web page load (if connected)?
7. Press **Windows key** (launcher), **Windows key + A** (quick settings), **Windows key + W**
   (overview of windows): do they open?
8. Lock screen: press **Windows key + L**. The RIVEN lock screen appears; press **Enter**
   twice to unlock (the live user has no password).
9. Open **Settings** (gear icon) → **System**: what does it say for the graphics device?

## 5. Create the diagnostic report

1. Plug in the second USB stick (if you have one), open **Files** (folder icon in the dock)
   and click the stick once in the left column, so that it is mounted.
2. Open the launcher (Windows key), type **diagnostic**, open **Diagnostic Report**.
3. It collects information (about a minute), lists what it collected and asks
   *"Save it as /media/riven/…/riven-report-….tar.gz? [Y/n]"*: press **Enter**.
   - The path must start with `/media/riven/` (the stick). If it says `/home/riven/…`
     instead, the stick was not mounted: the report would be lost at shutdown. Then press
     **n**, mount the stick in Files and run the report again. Without a second stick, take
     phone photos of the screens from step 4 instead.
4. The report contains no user names, network names, addresses or serial numbers, and is
   not sent anywhere. You decide whether to share it.

## 6. Switch off and return to Windows

1. Open the launcher → power icon → **Shut down**.
2. Remove the RIVEN stick when the PC is off. Start the PC: Windows starts as before.

## 7. Report back

Send: the yes/no answers from step 4, the report file (or photos), and anything unexpected
(error messages, freezes, black screens: note the step). These results become the "real
hardware" row in CHECKLIST.md; until then RIVEN is verified in virtual machines only.
