RIVEN Repair kit - README
=========================

Start it: see "START HERE.txt" (double-click "Repair RIVEN", or "bash repair.sh" in a terminal opened in this folder).

Folder layout
  Repair RIVEN.desktop   the double-click launcher (opens Konsole and runs repair.sh)
  repair.sh              the same thing from a terminal
  lib/riven_repair.py    the program (person side: dialogs; root side: the work, started once with pkexec)
  lib/repairlib.py       the matching / fstab / places / report logic (unit-tested: tests/repair-kit in the RIVEN source)
  repo/                  offline apt repository (Packages.gz, Release, *.deb, kit.json = what it is built for)
  reports/               repair-<date>.txt (+ repair-<date>-files.txt: every removed and kept file)

What it does, in order
  1. Notes versions and disk usage for the report.
  2. Free space: RIVEN Move copied Windows Desktop, Documents, Downloads, Pictures, Music, Videos and OneDrive
     into the RIVEN home folder. Every RIVEN file in those folders is compared with the Windows file at the
     same place (C:\Users\<you>\Desktop\a\b.txt <-> ~/Desktop/a/b.txt; Move's "b (from Windows).txt" clash names
     are matched to "b.txt"). It shows how much would be removed and asks once.
  3. Backs up every configuration file it changes to /var/backups/riven-repair-<date>/ and writes rollback.sh there.
  4. Adds a read-only mount of the Windows drive at /mnt/windows: the same single marked /etc/fstab line RIVEN Move
     writes ("riven-move-root link-mount": ntfs3, ro, nofail, systemd automount, files not executable), so the two never
     add a second line. Then the links ~/Windows Desktop, ~/Windows Documents, ... (only for folders that
     exist on Windows) plus the same entries in File Explorer's places.
  4b.(after step 2) Moves broken leftovers of the disk-full days to the backup folder: 0-byte NVIDIA shader cache files
     (~/.cache/nvidia, ~/.nv/GLCache), a 0-byte ~/.config/kwinoutputconfig.json, 0-byte *.json state files in
     ~/.local/state/riven and /var/lib/riven, and - only when LibreWolf has no (or an empty) profiles.ini - 0-byte
     installs*.ini and profile folders from 2026-12-09..12 without user data. Non-empty user files are never touched.
  5. Installs the programs in repo/ (now: vlc, flameshot) with apt from this folder only. It first simulates the
     install and stops if apt would remove anything, touch the NVIDIA driver or kernel, or install anything that
     is not exactly what the kit was built for. The NVIDIA pin (620.70.10) in /etc/apt/preferences.d stays in effect.
  6. Optional quick "btrfs balance -dusage=5" when the disk has under 1 GB unallocated.
  7. Writes the report to reports/ (when the drive is read-only: briefly opens it for writing, else ~/riven-repair-reports).
     Wi-Fi passwords are never written (nmcli without secrets, and the text is filtered).

How copies are matched (decision)
  A RIVEN file is removed only when ALL of these hold:
    - it is a regular file (links, devices and the like are never removed),
    - the Windows file at the same relative path is a regular file on a different filesystem,
    - same size,
    - same content: the default "full" mode compares every byte of both files (slower, ~1-3 min for 25 GB on
      NVMe, but no guessing). "--compare fast" compares files up to 64 MB byte by byte; bigger files additionally
      need the same modification time (+-2 s) and identical first 16 MB, last 16 MB and 16 spread 1 MB blocks.
  Each file is re-checked (type and size on both sides) right before it is removed. Folders are removed only when
  this run emptied them and they also exist on Windows. Anything that differs or exists only on RIVEN is kept.

Options (repair.sh passes them on)
  --yes                 no questions (also removes the matching copies without asking)
  --no-gui              text only, no kdialog windows
  --windows-root DIR    a Windows drive (with Users/<name>) or a Windows user folder; default: the drive this kit is on
  --windows-home DIR    the Windows user folder itself
  --report-dir DIR      where to write the report
  --user NAME           the RIVEN account (default: whoever started it)
  --compare full|fast   see above
  --skip-cleanup --skip-leftovers --skip-links --skip-packages --skip-balance
  --dry-run             only look and report

Test run without questions (for example in a VM copy of the install, with a fake Windows folder):
  sudo bash repair.sh --yes --no-gui --user len --windows-root /srv/fakewin --report-dir /root/repair-reports
  - /srv/fakewin holds Users/Len/Desktop, Users/Len/Documents, ... (or pass the user folder itself)
  - a fake folder on the RIVEN disk needs --allow-same-filesystem (normally a copy and its original are never
    on one filesystem; a tmpfs or a loop-mounted NTFS image as /srv/fakewin avoids the flag)
  - a folder that is not an NTFS partition gets no fstab line; the links then point straight at that folder
  - a loop-mounted NTFS image (mkntfs) exercises the real fstab + /mnt/windows path

Later runs: once /mnt/windows is set up, files there are not executable (fmask=133, RIVEN Move's choice), so the
double-click launcher may ask before running or refuse; use:  bash /mnt/windows/RivenRepair/repair.sh

Undo
  sudo bash /var/backups/riven-repair-<date>/rollback.sh   restores fstab and the places file, removes the links
  Removed copies are not restored: the originals are on Windows (copy them back from "Windows Desktop" etc.).
  Packages: sudo apt-get remove $(cat /var/backups/riven-repair-<date>/installed-packages.txt)
