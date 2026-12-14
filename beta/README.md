# RIVEN beta launch kit

Everything for launching **RIVEN 1.0 Public Beta 1 (Leviathan)**: a website, a page for your parents, guides for
testers, release notes, a feedback form and ready-made posts. Every claim in here was checked
against `docs/RIVEN_FEATURES.md`, `CHANGELOG.md`, `PRIVACY_CHARTER.md` and the handover notes
(2026-12-08). Anything you still need to fill in is marked **TODO**.

## What's in this folder

| File | What it is | How to use it |
|---|---|---|
| `site/index.html` | The beta website: one file, works offline, loads nothing from other servers (no trackers, no cookies, no analytics, no web fonts from the internet). | Double-click to preview. Put it online (see below). For invited testers, send this file with the prepared USB kit. The checklist exports a local text report. Replace the invitation instructions before public distribution. |
| `for-parents.pdf` | A warm, two-page, no-jargon explainer for Mum and Dad, written as if from you. | Send it, print it, or show it on a screen. **Read it first and change anything that doesn't sound like you**, especially "Why I made it" and the sign-off. |
| `for-parents.html` | The same, as a web page. | Open in a browser. |
| `BETA-TESTER-GUIDE.md` | Step by step for testers: make the stick, boot it (keys by brand), what to test, save and send a report, install next to Windows, safety notes. | Link it from the site ("Tester guide" button) and from the download page. |
| `KNOWN-ISSUES.md` | The honest list of what's untested or not working yet. | Link it next to the download. Update it as testers report. |
| `RELEASE-NOTES-beta1.md` | "RIVEN 1.0 Public Beta 1 (Leviathan)" notes: highlights by audience, what's new, known issues. | Paste into the release page (GitHub release, forum post…). |
| `FEEDBACK-FORM.md` | The questions for the feedback form, with question types and a privacy note. | Copy into Google Forms or Tally, then put the form's link everywhere it says `TODO-feedback-form-link` / `TODO-form-link`. |
| `ANNOUNCEMENT.md` | Short post (X/Bluesky/Mastodon), Reddit/forum post, Discord message, email and text to family. | Copy, fill in the links, post. |
| `src/` | The sources the two HTML pages are built from (page text, the fonts and their licences, the build script). | Only needed if you change the pages (below). |

### Changing the website or the parents page

Edit the text in `src/site.html` or `src/for-parents.html` (not the built files), then run from
the repository folder:

```powershell
node beta/src/build.mjs --pdf
```

This rebuilds `site/index.html`, `for-parents.html` and `for-parents.pdf` (the PDF is made with
Microsoft Edge). It refuses to build if a page would load anything from the internet.

Fonts: Space Grotesk and Inter, under the SIL Open Font License (licence texts in `src/fonts/`).

## Putting the website online (free)

The website is the single file `site/index.html`. Two easy options:

**Netlify Drop (easiest, 2 minutes, no Git):**
1. Go to <https://app.netlify.com/drop> and make a free account.
2. Drag the **`site`** folder onto the page. You get an address like `riven-xyz.netlify.app`.
3. In Site settings → Domain management you can rename it or add your own domain later.

**GitHub Pages:**
1. Create a free GitHub account and a new **public** repository, e.g. `riven-site`.
2. Click **Add file → Upload files**, upload `index.html` from the `site` folder, **Commit**.
3. Settings → **Pages** → Source: *Deploy from a branch* → Branch **main**, folder **/ (root)** → Save.
4. After a minute it's live at `https://<your-name>.github.io/riven-site/`.

Either way, the page itself tracks nobody. The hosting company keeps ordinary server logs (visitor
IP addresses), as every web host does. Don't switch on their "analytics" add-ons.

## Launch checklist (things only you can decide or do)

**Before anyone downloads anything**
- [ ] **Test Public Beta 1 on 2–3 real PCs first**, ideally different brands, including one laptop and
      one with Intel or AMD graphics. The dev6 fixes (Wi-Fi, installer checks) are not built into
      an image yet; build them, write a stick, and check Wi-Fi, sound, the installer next to
      Windows, and that Windows still starts afterwards.
- [ ] **Decide what testers download.** The guide assumes a **ZIP of the USB stick files** (what
      the stick-making script builds), copied onto a FAT32 stick. That's the only form where
      "Save report to USB stick" works. A plain ISO written with Rufus/Etcher also starts RIVEN,
      but that stick is read-only, so reports can't be saved onto it. If you offer the ISO
      (`riven-1.0.0-public-beta1-x86_64.iso`) too, say so in the guide. The guide calls the ZIP
      `riven-1.0.0-public-beta1-usb.zip`.
- [x] **Version name:** fixed as `1.0.0-public-beta1`, codename "Leviathan"
      (`build/config/versions.env`), shown as "RIVEN 1.0 Public Beta 1 (Leviathan)".
- [ ] **Where the download is hosted.** The file is about 2.5 GB. GitHub Releases allows at most
      2 GB per file, so it doesn't fit as one file. Options: SourceForge (free, used by many
      distributions, but shows ads on its pages), Internet Archive (free, slow), Cloudflare R2
      (10 GB free, no download fees, a little setup), or split files. Publish the **SHA-256**
      checksum next to it.
- [ ] **A contact email** just for RIVEN (e.g. a free Proton Mail address), not your personal one.
- [ ] **The feedback form**: create it from `FEEDBACK-FORM.md`, turn off "collect email
      addresses" / sign-in requirements, and paste its link everywhere.
- [ ] **Fill in every TODO** in `src/site.html` (then rebuild), the guide, the release notes and
      the announcements. Search for `TODO`.

**Names, licences and legal**
- [ ] **Name check for "RIVEN".** There is a well-known game called *Riven* (Cyan, the Myst
      sequel), and other products use the word. Search the trademark databases (EUIPO, USPTO,
      UK IPO) for software (class 9) before you spend money on a domain or logo merchandise.
- [ ] **Familiar app names.** RIVEN shows open-source apps as "Notepad", "Paint", "File Explorer",
      "Snipping Tool", "Phone Link", and the Store is "laid out like the Microsoft Store". These
      names are Microsoft's. For a private project that's fine; for a public release, consider
      asking someone who knows trademark law, or switching to generic names ("Text Editor",
      "Files", "Screenshot") with the Windows name shown as a search keyword.
- [ ] **A licence for RIVEN's own code** (the shell, Control Center, Store, Move, Cyber Lab…).
      The repository has no LICENSE file yet. Common choices: GPL-3.0 (stays open) or MIT
      (anyone can reuse it). Without a licence, nobody may legally reuse or redistribute it.
- [ ] **Bundled software licences.** Debian packages each carry their licence in
      `/usr/share/doc/<package>/copyright`; that's normally enough. Check separately:
      NVIDIA's driver (redistribution terms of NVIDIA's own licence), LibreWolf (MPL-2.0 and its
      name and logo), the fonts (OFL, licence files must ship), iTerm2 colour schemes, gemoji and
      Kagi's bang list (MIT: keep their notices). Steam, Discord and similar are not bundled,
      only installed on request, which keeps you clear of their licences.
- [ ] **Debian and KDE trademarks:** "based on Debian" and "uses KDE software" are fine. Don't
      use their logos without checking their trademark policies. The site's footer already
      credits both and says RIVEN isn't affiliated.
- [ ] **Privacy policy.** The Privacy Charter says a formal privacy policy needs a named person
      or company responsible. Collecting emails in a feedback form makes you responsible for them
      (GDPR in the UK/EU). The privacy note in `FEEDBACK-FORM.md` is a starting point: add your
      name and contact address.

**On launch day**
- [ ] Put the site online and click every button.
- [ ] Post the announcements (check each subreddit's self-promotion rules first).
- [ ] Watch for the first reports and update `KNOWN-ISSUES.md` as you learn.

## What's honest on the site (keep it that way)

The site and documents say only what's built and checked today: tested in virtual machines;
real-PC tests under way; Wi-Fi fixes for some Realtek cards not yet proven; installing needs free
space on the Windows drive; Secure Boot must be off; RIVEN's own update server isn't online yet.
When something gets proven on real hardware, update the "It's a beta" box in `src/site.html`,
`KNOWN-ISSUES.md` and the release notes together.
