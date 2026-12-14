# The RIVEN Discord server

The official RIVEN Discord server is where users, beta testers and the people building RIVEN talk.
It is **not public yet**: the invite link will be published in
[.github/SUPPORT.md](../../.github/SUPPORT.md) and the README when it is. Until then, no RIVEN
document links to it.

## What the server offers

- **Announcements and releases**: every published RIVEN release is posted automatically (see
  "How releases reach Discord" below), next to news from the project.
- **Help**: ask questions, get help with the USB stick, starting RIVEN, Wi-Fi, graphics, the
  installer and moving from Windows.
- **Community**: general chat, screenshots of your RIVEN desktop, ideas.
- **The beta programme**: apply to become a Beta Tester and get private tester channels. The
  process is in [BETA_TESTING.md](BETA_TESTING.md).
- **Private tickets** for things that shouldn't be public (below).

## Channel map (summary)

The server itself is the source of truth; channel names there may differ slightly from this
summary. When channels change, update this table.

| Category | What's in it | Who sees it |
|---|---|---|
| Start here | rules (the [Code of Conduct](../../CODE_OF_CONDUCT.md)), announcements, releases, roles | everyone |
| Community | general chat, desktop screenshots, ideas | everyone |
| Help | questions and answers about using RIVEN; the ticket panel | everyone |
| Beta programme | how to apply, the application | everyone |
| Beta testers | tester announcements and builds, tester chat, the bug-report forum | Beta Tester role |
| Staff | moderation and project work | staff |

## Tickets

Tickets are private channels between you and the staff, opened from the ticket panel in the Help
category.

| Ticket category | Use it for | Who sees it |
|---|---|---|
| **Staff Report** | behaviour that breaks the Code of Conduct, here or on GitHub | you and the staff |
| **Security Vulnerability** | security problems in RIVEN ([SECURITY.md](../../SECURITY.md)) | you and the project leadership only |

Other ticket categories may exist; the panel lists them. Never post a security problem in a
public channel, and never paste a problem report with personal data in one.

## How releases reach Discord

When a release is published on GitHub (a pre-release or a full release), the workflow
[`.github/workflows/discord-release.yml`](../../.github/workflows/discord-release.yml) posts it to
the releases channel as a RIVEN-coloured card: violet for releases, gold for pre-releases, with the
start of the release notes, a link to the full notes, the channel (Pre-release / Release) and up to
eight attached files with their sizes. It can ping one role. Text in release notes can never ping
@everyone or @here.

A second workflow,
[`.github/workflows/discord-ci-failure.yml`](../../.github/workflows/discord-ci-failure.yml), posts
a short notice to a staff channel when a watched workflow fails (today: the release announcement
itself; add each new CI workflow's name to its list when one is created). Failures in pull requests
from forks are not posted.

Neither workflow can run until the repository is on GitHub. Both do nothing (and don't fail) while
their webhook secret is missing.

### Setting it up

1. **Webhooks.** In Discord: Server Settings → Integrations → Webhooks → New Webhook. Pick the
   releases channel, name it (for example "RIVEN Releases"), and Copy Webhook URL. Make a second
   webhook for the staff channel that should get CI failures.
2. **Role to ping (optional).** User Settings → Advanced → Developer Mode on; then Server
   Settings → Roles, right-click the role → Copy Role ID.
3. **Secrets.** On GitHub: the repository's Settings → Secrets and variables → Actions → New
   repository secret:

   | Secret | Value | Needed |
   |---|---|---|
   | `DISCORD_RELEASE_WEBHOOK` | the releases channel's webhook URL | for release posts |
   | `DISCORD_RELEASE_ROLE_ID` | the numeric role ID to ping | optional |
   | `DISCORD_CI_WEBHOOK` | the staff channel's webhook URL | for CI failure notices |

4. **Test.** Actions → "Announce release on Discord" → Run workflow, with the tag of an existing
   published release. The same button re-posts a release that went out before the webhook existed.

A webhook URL lets anyone who has it post into that channel. Keep it only in GitHub's secrets,
never in a file, an issue or a screenshot. If one leaks, delete the webhook in Discord and make a
new one.

**Downloads.** GitHub Releases accepts files up to 2 GB, and the RIVEN USB zip is larger (see the
launch checklist in [beta/README.md](../../beta/README.md)). Put the download link and the SHA-256
checksum in the release notes, so the Discord card's "Full release notes" link leads to them.

## Keeping links honest

RIVEN's documents only link to places that exist. While the server is private:

- No invite link appears anywhere. Documents say the link will be added when the server is public.
- `.github/ISSUE_TEMPLATE/config.yml` has the Discord contact link commented out.

When the server goes public, create **one permanent invite** (Never expire, No limit) into a
public channel such as the rules, and add it everywhere in the same change:

- [ ] `.github/ISSUE_TEMPLATE/config.yml` (uncomment the contact link)
- [ ] `.github/SUPPORT.md`
- [ ] `README.md` (Community section)
- [ ] `CODE_OF_CONDUCT.md` and `SECURITY.md` (where they mention the server)
- [ ] `beta/ANNOUNCEMENT.md`, `beta/src/site.html` (then rebuild the site) and the tester guide's
      TODOs, if the server becomes the place for feedback
- [ ] this page

Search the repository for `TODO` and "Discord" to find them. If the invite ever changes, update
the same list, and check that old links in published releases still lead somewhere sensible.
