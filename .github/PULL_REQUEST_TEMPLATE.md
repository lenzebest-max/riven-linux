<!-- Thanks for contributing to RIVEN. Please read CONTRIBUTING.md first. Keep the parts that apply. -->

## What and why

<!-- What does this change, and what problem does it solve? Link the issue if there is one (e.g. "Fixes #12"). -->

## How it was tested

<!-- Say what actually ran, not what should work. "Not tested" is an honest answer; say why. -->

- [ ] Build stages run (e.g. `packages`, `repo`, `image-desktop`, `iso-desktop`):
- [ ] VM tests (e.g. `test-desktop` bios/uefi, `tests/installer/qemu-install-test.sh uefi`, VirtualBox):
- [ ] Unit tests and smoke scripts (e.g. `tests/system/test_riven_wifi.py`, `tests/brand/identity-test.sh`):
- [ ] Real hardware (machine, and what was checked):

<!-- Screenshots or report excerpts for visible changes are welcome. Remove personal data first. -->

## Checklist

- [ ] `CHANGELOG.md` has an entry under the version in progress.
- [ ] Major technical choices are recorded in `DECISIONS.md` (alternatives, choice, why).
- [ ] `docs/RIVEN_FEATURES.md` is updated, and statuses stay honest: "built" only when it was compiled, opened and its tests pass.
- [ ] `bash tests/brand/no-*-left.sh` passes (the old project name must not come back).
- [ ] New executable scripts are added to the executable list in `packages/riven/debian/install-extra.sh`.
- [ ] No secrets, keys, tokens, passwords or personal data (names, Wi-Fi names, addresses, serial numbers) in code, tests, logs or screenshots.
- [ ] `PRIVACY_CHARTER.md` is updated if this adds or changes a network connection RIVEN makes.
