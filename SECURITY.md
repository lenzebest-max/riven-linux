# Security policy

## Supported versions

RIVEN is in public beta. Only the current public beta receives security fixes.

| Version | Supported |
|---|---|
| 1.0.0-public-beta1 "Leviathan" | yes |
| 1.0.0-dev builds and anything older | no: please move to the current beta |

RIVEN's own update server isn't online yet (see [beta/KNOWN-ISSUES.md](beta/KNOWN-ISSUES.md)), so
fixes to RIVEN's own packages reach testers in the next beta download. Debian's security updates
arrive normally through Update Center.

## Reporting a vulnerability

**Please never report a security problem in a public issue, a pull request or a public Discord
channel.** Report it privately:

1. **On the RIVEN Discord server: open a ticket of the category "Security Vulnerability".** That
   ticket is visible only to you and the project leadership. The server's invite link will be
   published in [.github/SUPPORT.md](.github/SUPPORT.md) when the server is public.
2. **On GitHub, once the repository is public:** use private vulnerability reporting (the
   repository's **Security** tab → **Report a vulnerability**). The repository isn't public yet,
   so this route doesn't exist today.

RIVEN has no security email address yet. When one exists, it will be listed here.

## What to include

- The RIVEN version, and whether it happened on the live USB stick or an installed system.
- What the problem is and what an attacker could do with it (for example: a normal user gains
  root, a local file leaks, a network service is reachable when it shouldn't be).
- Steps to reproduce it, or a proof of concept, as small as possible.
- The component, if you know it: a RIVEN package, script or service (`riven-*`), the shell,
  the installer, the firewall or other default configuration.
- Whether the problem is already public anywhere.

Leave out personal data you don't need to show the problem. If a report or log is needed,
remove passwords, Wi-Fi network names, email addresses and serial numbers first.

## What happens next

RIVEN is run by a very small team, so there is no fixed response time yet. You'll get an answer
in the ticket, and we'll agree with you when the problem can be made public, normally once a
fixed beta is available. If you'd like to be credited (for example in the changelog), say so in
the ticket.

## Scope

In scope: RIVEN's own code, packages, kernel configuration and default settings (everything in
this repository).

Problems in software RIVEN takes from Debian or other projects (the Debian base, KDE, Firefox,
LibreWolf, Wine and so on) are best reported to that project, for Debian through its security
team. Tell us as well if RIVEN's configuration makes the problem worse.

## How RIVEN is secured

[SECURITY_MODEL.md](SECURITY_MODEL.md) describes the threat model, what exists today and what
doesn't yet. [PRIVACY_CHARTER.md](PRIVACY_CHARTER.md) lists every network connection RIVEN makes.
