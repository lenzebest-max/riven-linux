# RIVEN Public Beta 1 · Beta tester handbook

**Beta weekend: Saturday 19 and Sunday 20 December 2026.**
Image: **1.0 Release Candidate 1** ([download](https://github.com/lenzebest-max/riven-linux/releases/tag/v1.0.0-rc1)).
Questions: [RIVEN Discord](https://discord.gg/FTH93XWmbb).

New to RIVEN? Read this page first, then follow the step-by-step [tester guide](BETA-TESTER-GUIDE.md).

## 1. What RIVEN is, and what a beta means

RIVEN is a Linux desktop built on Debian 13. It has its own kernel build, desktop, Control Center, Store and apps,
and is made to feel familiar if you come from Windows.

**Beta** means it works well enough to try, and that we already know about some problems (see
[known issues](KNOWN-ISSUES.md)). We're looking for the ones we *don't* know about. Your job isn't to like it.
Your job is to find where it breaks, and tell us exactly how.

## 2. Will my computer work?

| | Minimum | Recommended |
|---|---|---|
| Processor | 64-bit x86 (Intel or AMD), 2 cores | 4 cores or more, from the last ~8 years |
| Memory | 4 GB (slow in the live session) | 8 GB or more (16 GB to try Steam live) |
| Start-up mode | **UEFI** with **Secure Boot off** | — |
| USB stick | 8 GB (it gets erased) | USB 3 |
| Disk, to install | 40 GB free | 80 GB or more |
| Graphics | Anything; NVIDIA needs RTX 20 / GTX 16-series or newer for the fast driver | — |

Not supported in this beta:
- Macs
- old "legacy BIOS" PCs
- ARM laptops (Snapdragon)
- Secure Boot left on

Not sure? Use a virtual machine ([docs/TESTING-VIRTUALBOX.md](../docs/TESTING-VIRTUALBOX.md)). It needs nothing but
VirtualBox.

## 3. Before you start: checklist

- [ ] I have **backed up** anything important. A live test changes nothing, but installing always carries risk.
- [ ] I know my **BitLocker recovery key**, or know that BitLocker is off (guide, step 0).
- [ ] I have a **spare USB stick** I can erase, and the downloaded ISO **passed its checksum** (guide, step 1).
- [ ] I have a **network cable or phone tethering** ready, in case Wi-Fi doesn't work.
- [ ] I've read the [known issues](KNOWN-ISSUES.md), especially "Release Candidate 1 limitations".
- [ ] To install: Fast Startup is off and drive C: has enough free space (guide, steps 2 and 7).

> ⚠️ **Never choose "Use the whole disk" in the installer** unless you want everything on that disk erased, Windows
> included.

## 4. What we want to learn this weekend

1. **Does it start on your PC?** Which graphics, which screen, how long it takes.
2. **Does your hardware work?** Wi-Fi, Bluetooth, sound, webcam, touchpad, brightness, sleep and wake.
3. **Can you install it next to Windows**, and does Windows still start afterwards?
4. **Is everyday use smooth?** Browser, files, Store, updates, shutting down.
5. **Where were you confused?** Wording, missing buttons, things you expected to find.

## 5. Test scenarios (pick what fits your time)

| Time | Scenario | Steps |
|---|---|---|
| 15 min | **First look** | Start from the stick (or a VM), connect to the internet, open the browser, File Explorer and Control Center, shut down. Fill in the beta feedback form. |
| 45 min | **Hardware check** | Everything in guide step 5: screen, Wi-Fi, Bluetooth, sound, webcam, Store install, sleep and wake (laptops), shutdown. Save a report (guide, step 6). |
| 1 h | **Install next to Windows** | Guide step 7. Then check that both RIVEN and Windows start from the menu. |
| 30 min | **Daily driver** | On an installed RIVEN: run Update Center, install an app from the Store, copy files to and from a USB drive, restart twice. |
| 20 min | **Performance** | Time the boot, note `free -h` and app start times in the [performance report](https://github.com/lenzebest-max/riven-linux/issues/new?template=performance_report.yml). Older or low-end PCs are especially valuable. |
| 20 min | **Accessibility** | Control Center → Display → Scale (bigger everything), Appearance → Reduce motion. Can you get around with the keyboard only? Is any text too small or too faint to read? (There's no high-contrast theme yet: tell us if you need one.) |

## 6. Reporting

| What | Where |
|---|---|
| Something broke | [Bug report](https://github.com/lenzebest-max/riven-linux/issues/new?template=bug_report.yml). One problem per report, with steps and the saved report attached. |
| Your overall verdict | [Beta feedback form](https://github.com/lenzebest-max/riven-linux/issues/new?template=beta_feedback.yml). This is the post-test survey; please fill it in once at the end. |
| Speed numbers | [Performance report](https://github.com/lenzebest-max/riven-linux/issues/new?template=performance_report.yml) |
| An idea | [Feature request](https://github.com/lenzebest-max/riven-linux/issues/new?template=feature_request.yml) |
| A security vulnerability | **Privately**, as in [SECURITY.md](../SECURITY.md). Never in a public issue. |
| Personal, or you're stuck | Private ticket in Discord #get-support |

**A good bug report** has:
- what you did, step by step;
- what you expected;
- what happened, with the exact message;
- how often it happens;
- your hardware;
- the saved report.

Before you attach anything, check the screenshot and the Wi-Fi part of `quick-….txt`: they can show your network name.

## 7. If something goes wrong (recovery)

| Situation | What to do |
|---|---|
| Black screen when RIVEN starts | Hold the power button, start again, choose **More options → RIVEN · safe graphics**. Report your graphics card. |
| The stick doesn't show up in the boot menu | Secure Boot is probably still on, or the stick was written for "BIOS". Rewrite it with Rufus (GPT / UEFI) and check Secure Boot (guide, step 3). |
| Windows asks for a BitLocker recovery key | Enter the key from <https://aka.ms/myrecoverykey>. This happens once after changing Secure Boot. |
| After installing, the PC goes straight into RIVEN | Pick **Windows Boot Manager** in the menu at start-up. If the menu doesn't appear, use the boot-menu key (guide, step 4) and choose Windows Boot Manager. |
| Windows doesn't start any more | Boot the RIVEN stick → don't install anything → ask in Discord #get-support **before** changing partitions. Your Windows files are not touched by a live session. |
| RIVEN installed but broken after an update | At start-up choose **RIVEN snapshots** and pick the one from before the update, then Control Center → Backup & recovery to roll back. *(Not yet tested in this beta: please report how it went.)* |
| Want RIVEN gone | Ask us in #get-support first. A step-by-step uninstall guide comes with a later beta. |
| Disk full on an installed RIVEN | Control Center → Storage. RIVEN Move's copies of Windows folders are the usual cause; links take no space. |

## 8. FAQ

**Does trying RIVEN change my computer?** Running from the stick doesn't. Only the installer changes disks, and only when
you confirm.

**Why must Secure Boot be off?** RIVEN's start-up files aren't signed with a key Microsoft accepts yet.

[Download and verify the ISO](../RELEASE.md).

**Is anything sent to you automatically?** No. Reports are saved locally (on the stick in the live session), and you
decide what to share.

**Will my games run?** Many do, through Steam and Proton. Games with some kinds of anti-cheat don't run on Linux at all.
Check [ProtonDB](https://www.protondb.com).

**Can I run Windows programs?** Often, through Wine (preinstalled). Some don't work.

**What changed since the beta?** Release Candidate 1 is the last step before RIVEN 1.0: a friendlier Welcome, plainer settings, Bluetooth pairing, Desktop Studio with ready-made themes, and Firefox as the browser. The image contains 1,972 packages on Debian 13 with kernel 6.18.59-riven1.

**Will there be updates during the weekend?** Debian security updates arrive through Update Center. RIVEN's own packages
change with a new download; we'll announce a new image only once it has been tested.

## 9. Support during the weekend

- **Discord #help** for questions. Testers and the team answer. Please search first.
- **Discord #get-support** opens a private ticket, for anything with personal data.
- **GitHub issues** for bugs. The team triages new reports with severity and area labels. Confirmed ones get
  `severity: …` and, when fixed, `fixed-in-source` → `verified`.
- **Response goals during the weekend:**
  - critical problems (can't boot, data at risk): same day;
  - everything else: within 48 hours.

## 10. Documents

- [Tester guide](BETA-TESTER-GUIDE.md): step by step
- [Known issues](KNOWN-ISSUES.md)
- [Release notes](RELEASE-NOTES-beta1.md)
- [Download and verify](../RELEASE.md)
- [Changelog](../CHANGELOG.md)
