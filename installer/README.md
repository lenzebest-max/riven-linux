# installer/

**Status: exists.** RIVEN's installer is the Calamares 3.3 engine with RIVEN's own
configuration, sidebar, stylesheet, slideshow and branding (D-020). The files live in
`desktop/rootfs/etc/calamares` and `desktop/rootfs/usr/share/calamares/branding/riven` and
ship in the live-only package `riven-installer`; the helpers it runs inside the new system
are in `desktop/rootfs/usr/lib/riven/installer` (package `riven-base`).

Plain installer (D-036): every text the installer shows is RIVEN's own English in
`installer/plain-english/calamares_en.ts`. After editing it, run
`.superpowers/tools/sdk-run.sh installer/plain-english/build.sh` (SDK, Qt 6 lrelease): it
compiles `desktop/rootfs/usr/share/calamares/lang/calamares_en.qm` in the SDK's copy of the
repository (`$SDK/tmp/repo/...`; copy it back, it is committed) and checks every source text
against the installed Calamares (SDK test tool: `sdk-apt.sh calamares`). Keep the `&` keys the
install test presses: `&Next`, `&Install`, `Lo&ck` (Alt+C).

Pages (settings.conf): Start, Disk, then "You" = Time zone, Keyboard, name and password (the
sidebar folds the first two into "You" by their English names), Check, Install, Done. The
install test (`usr/lib/riven/tests/install-driver`) presses Next in exactly this order.

Tests: `tests/installer/qemu-install-test.sh bios|uefi|uefi-luks` (real installer driven by
keyboard in QEMU). Manual guide: `docs/TESTING-VIRTUALBOX.md`. Not built yet: optional
software selection, first-run Welcome, migration hand-off.
