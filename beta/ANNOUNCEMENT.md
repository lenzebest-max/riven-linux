# RIVEN Public Beta 1: announcement texts

Ready to copy. Replace every `TODO-…` link first. Tone: honest, warm, no hype.

---

## 1. Short post (X / Bluesky / Mastodon, under 300 characters)

> RIVEN 1.0 Public Beta 1 (Leviathan) is out: a free Linux desktop on Debian 13 that looks premium, has no
> telemetry or ads, plays your games and makes leaving Windows easy. Try it from a USB stick,
> nothing on your PC changes. Testers wanted 🙏 TODO-site-link

*(about 270 characters with a short link)*

Alternative:

> I've been building my own Linux desktop. RIVEN Public Beta 1 is ready for testers: Debian 13 base,
> familiar Windows-style apps and shortcuts, privacy by default, a Cyber Lab for learning
> security. Runs from a USB stick. Tell me what breaks: TODO-site-link

---

## 2. Longer post (Reddit / forums)

Before posting on r/linux or similar, read the subreddit rules: many don't allow self-promotion
or only allow it in a weekly thread. r/linux generally expects distro posts to be substantial and
honest. Good alternatives: r/linux_gaming (only with the gaming angle), r/DistroHopping,
r/opensource, r/debian (only if it's clearly a Debian derivative post and allowed). Reply to
comments, especially critical ones, calmly and factually.

**Title:** RIVEN Public Beta 1: a Debian 13-based desktop focused on privacy, a familiar layout for
people coming from Windows, and an easy move. Looking for testers.

> Hi all. I've been working on RIVEN, a desktop distribution built on **Debian 13 (trixie)**. It
> uses KDE's KWin as the compositor with its own Qt 6 / QML shell, its own Control Center and
> Store, and a 6.18 kernel build. Today I'm opening a public beta and I'd really value testers.
>
> **What it tries to do**
> - Make switching from Windows painless: proven KDE/open-source apps presented with familiar
>   names (Notepad = KWrite, File Explorer = Dolphin, Paint = KolourPaint…; the real name and
>   licence stay in Help → About), Windows keyboard shortcuts, a plain-English Calamares
>   installer that defaults to installing next to Windows, and "RIVEN Move" to bring files,
>   browser profiles, Wi-Fi networks and app equivalents over from Windows, macOS or Linux.
> - Privacy by default: no telemetry, no accounts, LibreWolf with uBlock Origin, optional
>   encrypted DNS, OpenSnitch, incoming firewall. Every connection the system makes by itself
>   is listed in a public Privacy Charter (NTP, ClamAV definitions, uBlock lists, weather only
>   for a place you add).
> - Gaming: NVIDIA's open kernel driver via DKMS, Steam/Heroic/Lutris library, GameMode,
>   MangoHud, Proton GE.
> - Learning security: a "Cyber Lab" with 11 defender-style missions running on localhost only,
>   and a toolkit of 168 Debian-packaged tools in Kali-style categories.
>
> **Honest status**
> - Tested mainly in virtual machines. Real-hardware testing has just started (one PC so far).
> - Installing next to Windows hasn't completed on real hardware yet; the causes of the first
>   failures (Fast Startup, a 90 %-full NTFS drive) are now detected and explained up front.
> - Wi-Fi fixes for some Realtek chips (rtw89 / rtw88) are in but unproven.
> - No Secure Boot yet (no signed shim), UEFI-only USB stick, and no public package repo yet;
>   Debian's own updates work.
> - Full list: TODO-known-issues-link
>
> **How to help:** run it from a USB stick (changes nothing on disk; NTFS is mounted read-only).
> The live stick saves a diagnostic report onto itself; nothing is sent anywhere. Tester guide:
> TODO-guide-link · Feedback form: TODO-form-link · Download + SHA-256: TODO-download-link
>
> Big thanks to the Debian and KDE communities: this sits entirely on their work. Happy to
> answer questions, and criticism is welcome.

---

## 3. Discord message

> 🐉 **RIVEN 1.0 Public Beta 1 (Leviathan) is out!**
> My Linux desktop is ready for testers. Built on Debian 13, no telemetry, no ads, familiar
> Windows-style apps and shortcuts, a Gaming Center, and a Cyber Lab for learning security.
>
> ✅ Runs from a USB stick, nothing on your PC changes
> ⚠️ It's a beta: tested mostly in VMs, some Realtek Wi-Fi still being fixed, Secure Boot needs to be off
>
> 📥 Download: TODO-download-link
> 📖 Tester guide: TODO-guide-link
> 📝 Feedback: TODO-form-link
>
> If it breaks, that's exactly what I need to hear. Drop a message here or use the form 🙏

---

## 4. Text / email to family

**Subject:** The thing I've been building: RIVEN

> Hi Mum and Dad,
>
> You know I've been working on a computer project for a while. It's called **RIVEN**, and it's
> my own version of the program that runs a whole computer, like Windows, but designed to be
> beautiful, private and easy to use. I'm about to let other people try it for the first time,
> which is called a "beta".
>
> I've attached a short two-page explanation in plain English (no jargon, promise).
>
> The main thing to know: you can try it from a USB stick, and it **doesn't change anything on
> your computer**. Switch off, take the stick out, and Windows is exactly as before.
>
> If you'd like, I'd love to show you in person; it takes about 20 minutes. And if anything
> confuses you, please tell me. That's genuinely the most helpful thing.
>
> Love,
> Len

*(Attach `for-parents.pdf`.)*

Short text message version:

> Hi! The computer project I've been working on, RIVEN, is nearly ready for other people to try 🎉
> I made a short, jargon-free explainer for you, attached. Could I show you it next time I'm over?
> It runs from a USB stick and doesn't change anything on your computer. ❤️
