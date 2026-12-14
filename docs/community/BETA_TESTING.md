# The RIVEN beta programme on Discord

Anyone can test RIVEN on their own: the [tester guide](../../beta/BETA-TESTER-GUIDE.md) has
everything needed. The beta programme on the RIVEN Discord server is for people who want to test
regularly: testers get a private space, early builds and a direct line to the people fixing things.

This page describes the programme. **How to test** (making the stick, starting RIVEN, what to
check, saving a report, installing next to Windows) stays in the tester guide; it isn't repeated
here.

## How it works

### 1. Apply

In the server's beta programme category, fill in the application. It asks for:

- your computer (make and model, processor, graphics, memory, Wi-Fi card), roughly as the
  [feedback form](../../beta/FEEDBACK-FORM.md) asks for it;
- how you'd test: from the USB stick only, or also installing next to Windows or on a spare disk;
- whether you've used Linux before (both answers are useful).

Don't put anything private in the application.

### 2. Review

Staff read the applications. They look for a spread of hardware (different brands, laptops and
desktops, Intel, AMD and NVIDIA graphics, different Wi-Fi cards) more than for experience. If
there are more applicants than needed, people with hardware nobody has tested yet go first. You
get an answer either way.

### 3. The Beta Tester role

Accepted testers get the **Beta Tester** role, which opens the private tester channels:

- **tester announcements**: new builds, what to focus on, what changed since the last build;
- **tester chat**: questions, comparing notes with other testers;
- **the bug-report forum**: one post per problem.

Builds shared there are for testers. Please don't repost them elsewhere: a test build can have
problems that are fixed before it's public.

### 4. Test and report

Test with the [tester guide](../../beta/BETA-TESTER-GUIDE.md), after checking
[known issues](../../beta/KNOWN-ISSUES.md).

Report each problem as **one post in the bug-report forum**, with the same information as the
[GitHub bug report form](../../.github/ISSUE_TEMPLATE/bug_report.yml): RIVEN version, live stick or
installed, hardware, area, severity, steps, what you expected, what happened, how often. Once the
repository is public, staff copy confirmed problems into GitHub issues, or you can open one
yourself. The [feedback form](../../beta/FEEDBACK-FORM.md) is for your overall impressions.

**Problem reports from the stick** (the `riven-reports` folder, step 6 of the guide) help most.
Before attaching one, open the quick-facts file and the screenshot and remove anything private,
such as your Wi-Fi network's name. If a report can't be cleaned up, ask staff to open a private
ticket for it rather than posting it in a shared channel.

Security problems never go in the forum: open a **Security Vulnerability** ticket
([SECURITY.md](../../SECURITY.md)).

### 5. Recognition

Testers whose reports have been confirmed and helped get something fixed receive the **Verified
Tester** role. Staff decide when, based on the reports themselves; there's no quota. With your
permission, testers can also be thanked by name in the release notes.

## Leaving

You can leave the programme at any time: tell staff, or ask for the role to be removed. Your
reports stay, so the fixes they led to can still be traced.

## Related

- [DISCORD.md](DISCORD.md): what the server offers, tickets, and how releases reach it.
- [CONTRIBUTING.md](../../CONTRIBUTING.md): other ways to help.
- [CODE_OF_CONDUCT.md](../../CODE_OF_CONDUCT.md): applies in every tester channel.
