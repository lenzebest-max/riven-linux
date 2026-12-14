# RIVEN improvement backlog

Concrete improvements found while auditing and working on 0.3, sorted by area. **Done**
items are in the 0.3 branch (see DECISIONS.md D-029..D-033) and still need the 0.3 test run;
everything else is open. Items name the file or component they touch, so each can be picked
up on its own. Not every idea here is decided: the ones that change behaviour people see
need an owner decision first (marked *decide*).

## Done in 0.3 (untested until the 0.3 build and test run)

Privacy
1. Firefox ESR policy: telemetry, studies, Pocket, sponsored tiles/suggestions, link prefetching off; HTTPS-only; strict tracking protection.
2. fwupd's automatic daily LVFS refresh off.
3. Installer no longer contacts deb.debian.org (internet check removed).
4. Wi-Fi: stable per-network random MAC address; IPv6 temporary addresses.
5. Notification text cannot load remote images (tracking pixels).
6. Media widget shows only local cover art (no request per track change).
7. Notifications advertise only what is implemented (`x-kde-display-appname` removed).
8. System log capped at 4 weeks / 500 MB.
9. Shell history skips commands typed with a leading space and duplicates.
10. riven-report: user-initiated, local, personal details removed and checked (D-028); saves to a USB stick when one is mounted.
11. Privacy Charter connection table rewritten to match the image.

Security
12. Firewall blocking incoming connections (`riven-firewall.service`).
13. sysctl hardening: kptr/dmesg restrict, ptrace scope, protected FIFOs/files, ICMP redirects off, TIOCSTI off, kexec off.
14. RIVEN Shell's KWin grants reduced to window list + virtual desktops (input injection and screen capture dropped).
15. Dev widget: no `git status` in repositories whose config could run programs; `--no-optional-locks`.
16. Notification links: only http(s) and mailto open.
17. Live admin rules only in RAM; live/test packages removed by the installer (D-032).
18. Live session mounts NTFS read-only.
19. Installer password minimum 8 characters.
20. Recovery: clear messages for "cancelled", "not accepted" and "pkexec missing".
21. `pkexec` is now a dependency (the Recovery Center could not run privileged actions without it).
22. Lock screen that works without Plasma (D-031).

Practicality and safety
23. Display changes revert after 15 seconds unless kept; the only display in use cannot be switched off.
24. Restart / Shut down from the launcher need a second click.
25. Stopping a system service needs a second click; session-critical services cannot be stopped.
26. "Switch back" and "Delete" for saved systems need a second click.
27. Recovery Center "Restart now" appears after a successful restore/undo in any language.
28. Quick settings Ethernet tile opens network settings instead of silently toggling the first VPN; VPN tile turns off the active VPN.
29. Launcher calculator accepts `=2+2` as the hint says.
30. File search: skips hidden and build folders while walking, stops when a newer search starts, ranks exact and prefix matches first.
31. Command output parsed in C.UTF-8 (no breakage on non-English systems).
32. Notification history capped at 200 and image data freed when cleared.
33. Snapshot names cannot break the snapshot list (control characters, commas).
34. Monthly Btrfs scrub (silent-corruption check) at idle priority.
35. Snapshot boot entries inherit the system's kernel options.
36. Gaming sysctl: `vm.max_map_count`, `split_lock_mitigate`.

## Open: privacy

37. Firewall and privacy page in the Control Center (on/off, "allow games on this network", list of open ports).
38. Per-app network permission using the per-app cgroups RIVEN already creates (`systemd-run --user --scope`) with nftables `socket cgroupv2` matching.
39. Connection monitor (process → destination → bytes), local only (PRIVACY_CHARTER §4).
40. Choice of time server in Control Center → System (Debian pool, a national server, own server, off). *decide*
41. DNS-over-TLS option via systemd-resolved (`DNSOverTLS=opportunistic`) with a provider list. *decide*
42. Clear "recent files" / thumbnails cache from Control Center → Privacy.
43. Optional automatic deletion of files in Trash older than 30 days.
44. Screenshot tool option to strip metadata.
45. Camera/microphone in-use indicator in the dock (PipeWire node state).
46. Clipboard: no clipboard history by default; if a history is added, exclude password managers (`x-kde-passwordManagerHint`).
47. Location services: none today; state it in the charter as a commitment.
48. Bluetooth discoverable only while the Bluetooth page is open.
49. Hostname: installer default "riven-<cpu>" is fine; allow a random name option. *decide*
50. Firefox: ship uBlock Origin via policy `ExtensionSettings`. *decide (third-party code)*

## Open: security

51. AppArmor userspace (`apparmor`, `apparmor-profiles`) so profiles load; the LSM is already in the kernel.
52. Firewall profiles Everyday / Enhanced / Maximum (SECURITY_MODEL §3).
53. `rivend` broker (Rust) replacing per-action pkexec helpers.
54. Automatic security updates for Debian packages with a notification and a pre-update snapshot (needs a charter entry: daily index download). *decide*
55. Update notifier in the shell (counts upgradable packages; RIVEN and Debian).
56. Secure Boot: user-owned keys (sbctl-style) and signed kernel/GRUB (D-006).
57. LUKS2 + systemd-boot or GRUB with argon2 once GRUB supports it; TPM2 unlock option.
58. USBGuard in Enhanced/Maximum profiles.
59. ClamAV scanner with quarantine (D-012), on demand.
60. Signed repository key with offline primary key and expiry handling (hosting / legal entity).
61. `riven-report`: optional encryption of the archive with a passphrase before sharing.
62. Sudo: `timestamp_timeout=5` and a visible "admin mode" indicator in the dock while a sudo/pkexec session is active.
63. Kernel lockdown=integrity in the Maximum profile; module signature enforcement once DKMS signing works.
64. Test that the firewall does not break DHCPv6/IPv6 on real networks (QEMU uses IPv4 user networking).

## Open: practicality and usability

65. Brightness and microphone OSD (only volume has one).
66. Bluetooth pairing (the UI says "not built yet") and connected-state display.
67. Display arrangement (drag monitors), refresh on hotplug.
68. ~~Control Center single instance~~ — done (D-033 batch).
69. Task Manager: update rows in place instead of resetting the list every 2 s; confirm before killing.
70. Dock position left/right/top and auto-hide (settings exist, not wired).
71. System tray for third-party apps (StatusNotifierItem).
72. ~~Low disk space warning~~ — done: shell notifies once per session below 5% or 3 GB free.
73. Snapshot space usage shown in Recovery Center (`btrfs qgroup` or `snapper` space info).
74. Backups of /home to an external drive (restic) with schedule and restore preview.
75. First-run Welcome: accent, environment, privacy choices, optional gaming bundle.
76. Keyboard layout switcher in quick settings and on the lock/login screen.
77. Caps Lock indicator on the lock screen.
78. Night light schedule (sunset/sunrise without location: fixed times).
79. Sleep/hibernate settings and "what happens when the lid closes".
80. Printer support (cups + a simple page) — today RIVEN has no printing. *decide*
81. Scanner support (sane-airscan) together with printing.
82. Default applications page (browser, mail, files, terminal).
83. Language and region page (today only the installer sets them).
84. Accessibility: screen reader (Orca) test, larger text setting, high-contrast theme.
85. Launcher: recent files and frequently used apps; calculator with units.
86. Notification "do not disturb" schedule.
87. Desktop widgets: battery widget for laptops; weather only with an explicit opt-in.
88. Quick settings: per-app volume.
89. Konsole profile: RIVEN banner on first start only.
90. Proper icons for the installer window (shows a generic "W").
91. GRUB theme: countdown bar thickness; menu height.
92. KWin Overview: wallpaper visible behind windows (today black).

## Open: gaming

93. Optional "Gaming" install: Steam (contrib), i386 Mesa/Vulkan, GameMode, MangoHud.
94. NVIDIA: proprietary driver via DKMS (headers are now packaged); test on RTX 50-series.
95. Gaming Hub app (library across Steam/Lutris/Heroic/Flatpak, per-game options).
96. Controller test page; Steam Input udev rules.
97. Firewall "allow games on this network" switch (Remote Play, LAN).
98. Shader cache size management.

## Open: build, release and quality

99. Pin Debian packages to snapshot.debian.org for reproducible images.
100. Build GRUB for the ISO from Debian packages instead of the build host's.
101. CI-style script that runs the whole test matrix overnight and writes a report.
102. shellcheck and qmllint in the package build (fail on errors).
103. Unit tests for nmcli/pactl/bluetoothctl/snapper parsers and settings import.
104. Theme tokens read at runtime from tokens.json (one source of truth; accents disagree today).
105. Translations (Qt linguist) — all strings already use qsTr.
106. Licence for RIVEN's own code. *decide (owner)*
107. Public hosting for the repository and ISO. *decide (owner)*
108. `riven-sessiond` only if measurements justify it (D-026).
109. Smoke pipeline: rerun `riven-build all` after the version bump (ISO name changed).
110. Kernel: BTF on (bpftrace, some systemd features) once the build host has more RAM.
