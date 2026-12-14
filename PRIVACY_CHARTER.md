# RIVEN Privacy Charter

Privacy is a design constraint in RIVEN, not a feature toggle. This charter states what RIVEN
does and does not do. Where something is not built yet, it says so. The charter must always
match actual behaviour: a change that would contradict it must change the charter first,
visibly, in the release notes.

> **Legal status.** This is the engineering charter. The formal Privacy Policy, Terms of
> Service and data-collection disclosure (drafts in `docs/legal/`, planned) need a named
> legal entity as data controller and legal review before they can be published or made
> enforceable. Until then, nothing here is a contract.

## 1. Commitments

1. **No telemetry by default.** RIVEN components send no usage data, crash reports or
   analytics unless you opt in, per category, with a description of the exact payload.
2. **No advertising and no ad trackers** in any RIVEN component.
3. **No sale or sharing of personal data.** RIVEN does not sell it, rent it or trade it.
4. **No forced accounts.** Installing, updating and using RIVEN require no account.
5. **Local scanning stays local.** The file scanner never uploads files or file hashes
   anywhere.
6. **AI sees nothing by default.** RIVEN AI reads files, terminal output or system state
   only when you explicitly share them. Cloud AI is off unless you enable a provider (see
   SECURITY_MODEL.md §6).
7. **No hidden collection.** Every network connection RIVEN itself makes is listed in §2.
   The Privacy Center shows them live.
8. **Optional diagnostics need consent each time**, and you see the report before it is
   sent.

## 2. Connections RIVEN itself makes

This table is the authoritative list for **RIVEN 1.0.0-dev1**, checked against the image's
configuration on 2026-12-06. "Automatic" means it happens without you asking.

| Purpose | Destination | When | Data sent | Automatic? | How to turn off | State |
|---|---|---|---|---|---|---|
| Clock (time sync) | Debian's NTP pool (`*.debian.pool.ntp.org`) via systemd-timesyncd | at start and every few hours while online | IP address, standard NTP request | **yes** | `sudo timedatectl set-ntp false` (or set your own server in `/etc/systemd/timesyncd.conf.d/`) | exists |
| Debian package lists and downloads | `deb.debian.org`, `security.debian.org` | only when you run apt or install software | IP address, the package files requested | no (apt's daily timers are present but configured to do nothing) | — | exists |
| RIVEN package lists and downloads | RIVEN's repository | only when you update | IP address, the files requested | no | the source ships **disabled** until RIVEN has hosting (`/etc/apt/sources.list.d/riven.sources`) | exists, disabled |
| Firmware updates | LVFS (`cdn.fwupd.org`) | only when you run `fwupdmgr refresh` | IP address, metadata request | no (fwupd's daily timer is switched off in RIVEN) | — | exists |
| Firefox ESR | Mozilla services, Safe Browsing phishing/malware lists (if this Debian build has them; not verified), your search engine, captive-portal check | while you use Firefox | per Mozilla's privacy notice; RIVEN turns **off** telemetry, studies, Pocket, sponsored tiles and suggestions, link prefetching (`/usr/lib/firefox-esr/distribution/policies.json`) | partly (Safe Browsing list updates, captive-portal check) | in Firefox's settings | exists |
| uBlock Origin filter lists (Firefox) | the list hosts (GitHub/jsDelivr CDNs, easylist.to, URLhaus) | every few days while Firefox runs | IP address, the list files requested | **yes** | uBlock Origin's settings (lists stay locked on by RIVEN policy) | 1.0 |
| Virus signatures (ClamAV) | `database.clamav.net` via clamav-freshclam | several times a day while online | IP address, ClamAV version, the signature files requested | **yes** | `sudo systemctl disable --now clamav-freshclam` (scans then use RIVEN's offline rules only) | 1.0 |
| Encrypted DNS (Privacy Center) | the provider you pick (Quad9, Mullvad, AdGuard, Cloudflare) | every DNS lookup, only after you choose a provider | IP address, the names you look up (encrypted on the way) | only after you choose | Privacy Center → Encrypted DNS → "Your network's DNS" | 1.0 |
| Weather app (KDE Weather, `kweather` 25.04) | `secure.geonames.org` (place search, time zone), `api.met.no` (forecast) | while the Weather app is open, and when you type a place to search | IP address, the text you search, the coordinates of the places you added; never your own location (kweather 25.04 has its "current location" button disabled) | no (only with the app open) | close the app | 1.0 |
| Weather on the desktop (rain, snow, fog over the wallpaper; the weather widget) | `api.open-meteo.com` | every 30 minutes, only once a place is added in Weather | IP address, the coordinates of the first place in Weather | **yes** (when a place exists) | desktop widget settings → "Weather on the desktop" off and no weather widget, or remove the places in Weather | 1.0 |
| Weather on the dock (Appearance → Fun touches, off by default) | `api.open-meteo.com` | every 20 minutes while switched on | IP address, the coordinates of the first place in Weather | no | switch it off | 1.0 |
| Update Center: checking | Debian mirrors, Flathub, LVFS (fwupd) | when you open it or press Check | IP address, package list requests | no | — | 1.0 |
| App Store: searching Flathub | `flathub.org` | when you search (Flathub must have been added) | IP address, the search | no | — | 1.0 |
| Security toolkit, gaming components, Tor, OpenSnitch | Debian mirrors (`deb.debian.org`) | only when you press Install | IP address, package names | no | — | 1.0 |
| GE-Proton | `api.github.com`, `github.com` | only when you press "Install latest GE-Proton" | IP address | no | — | 1.0 |
| Tor | the Tor network (guard relays) | only while you have the Tor service or Tor Browser running | as Tor Browser/Tor publish | no | Privacy Center → Tor service off | 1.0 |
| Tor Browser download and update check (`torbrowser-launcher`, preinstalled) | `aus1.torproject.org` (version check), `dist.torproject.org` (download), `torproject.org` (signing key) | only when you start Tor Browser: the first start downloads it, later starts check for a new version | IP address, the files requested | no | don't start Tor Browser | 1.0 |
| Web versions of Windows apps (Store, "Only on Windows" cards) | the site shown on the button (office.com, canva.com, …) | only when you press it; it opens in your browser | as that site publishes | no | — | 1.0 |
| Installer connectivity check | — | never: removed in 0.3 (RIVEN installs offline) | — | — | — | removed |
| Connectivity check (NetworkManager) | none configured | never | — | — | — | not used |
| Media cover art, images in notifications | — | never: RIVEN Shell shows only local cover art and strips images from notification text | — | — | — | blocked by design |
| Flathub | `flathub.org` / `dl.flathub.org` | only when RIVEN Move installs apps you ticked with "Use Flathub" on (D-025, D-035) | IP address, requested apps | no | — | 1.0 |
| RIVEN Move receiving | none: your other computer connects to this one | only while RIVEN Move shows a pairing code | the data you chose, inside your home network only (private addresses, firewall opening removed when Move closes); not encrypted on the local network | no | close RIVEN Move | 1.0 |
| Cloud AI | provider you choose | only on your request | the content you approved | no | off by default | planned |

**riven-report** (diagnostics) makes **no** connections: it writes a local file and you decide
whether to share it (D-028).

**On the network itself** (not connections to servers): Wi-Fi uses a different, stable
made-up MAC address for each network, IPv6 uses temporary addresses, and the firewall
blocks every incoming connection (D-033).

## 3. Third-party software

RIVEN can install software it does not control (Steam, browsers, Flathub apps, Wine
applications). Their privacy behaviour is governed by their own policies. RIVEN's role:

- The Store shows each app's source and declared permissions before installation.
- The Store's "Windows apps" list includes popular closed-source apps that collect data
  (Discord, Spotify, Steam, Zoom and others), as on Windows. Their app page says
  "This app sends data to its maker." before you install. RIVEN does not send them anything.
- The Privacy Center shows connections by application **where attribution is possible**. It
  cannot attribute every connection (shared system services, connections from sandboxes
  without process metadata, encrypted DNS inside apps) and cannot detect every tracker.
- Blocking a connection may break the application. RIVEN says so when you block.

## 4. Privacy Center (planned feature set)

Live connection monitor (process → destination → bytes), per-app network history, tracker
and suspicious-destination flags from local blocklists (no lookups sent anywhere), per-app
blocking via nftables, an audit log of permission changes, and exportable reports
(JSON/HTML) generated locally.

## 5. Data at rest

Today (0.3): the system log stays on the computer and is kept at most four weeks or 500 MB;
notification history lives only in memory for the session (at most 200 entries); shell
history skips commands typed with a leading space.


Logs and histories RIVEN keeps (update history, AI action log, scan history, privacy audit
log) are local, readable by you, deletable from the Privacy Center and documented with their
retention period.
