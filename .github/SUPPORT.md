# Getting help with RIVEN

RIVEN is a small project in public beta. Here is where to look and where to ask.

## Read first

- **[Known issues](../beta/KNOWN-ISSUES.md)**: the honest list of what's untested or not working
  yet, with what to do about each. Many first questions (Secure Boot, Fast Startup, BitLocker,
  a too-full Windows drive, Realtek Wi-Fi) are answered there.
- **[Tester guide](../beta/BETA-TESTER-GUIDE.md)**: making the USB stick, starting it, what to
  test, saving a problem report, installing next to Windows and going back.
- **[README](../README.md)**: what RIVEN is, how to build it, and links to the rest of the
  documentation.

## Ask

- **The RIVEN Discord server** is the place for questions, help and chat with other users and
  testers. <!-- TODO (owner): add the permanent invite link here when the server is public. -->
  The invite link will be added here once the server is public. See
  [docs/community/DISCORD.md](../docs/community/DISCORD.md) for what the server offers.
- **Found a bug?** Open an issue with the **Bug report** form. One problem per issue.
- **Have an idea?** Open an issue with the **Feature request** form.
- **Found a security problem?** Don't post it anywhere public. Follow [SECURITY.md](../SECURITY.md).
- **Someone's behaviour is a problem?** See [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md).

There is no RIVEN email address, website or forum yet. When one exists, it will be listed here.

## What to include when you ask

Help comes much faster with these:

1. **RIVEN version** (Control Center → System, or `cat /etc/os-release`).
2. **Live USB stick or installed** (next to Windows, or on its own disk), or a virtual machine.
3. **Hardware:** processor, graphics (all of them), memory, Wi-Fi card, and the computer's make
   and model if you know it.
4. **What you did, what you expected, and what happened instead**, with any message exactly as
   shown. A photo of the screen is fine.
5. **A problem report**, if you can:
   - on the live USB stick, open the launcher, type **report** and open **Save report to USB
     stick** (or run `riven-save-report`), then find the `riven-reports` folder on the stick in
     Windows;
   - on an installed RIVEN, open **Diagnostic Report** (`riven-report`) from the launcher.

**Before you share anything, remove passwords, Wi-Fi network names, email addresses and other
personal data.** The system report already leaves out names, addresses and serial numbers, but the
quick-facts file and the screenshot saved next to it can show your Wi-Fi network's name or what was
on screen. Anything posted in a public channel or issue can be read by anyone.
