# Contributing to RIVEN

Thank you for wanting to help. RIVEN is in **public beta** and is built by a very small team, so
the most useful help right now is testing it and telling us honestly what breaks.

Please read the [Code of Conduct](CODE_OF_CONDUCT.md) first. It applies everywhere RIVEN is
discussed: issues, pull requests and the Discord server.

## How to help today

### 1. Test the beta

- Follow the [tester guide](beta/BETA-TESTER-GUIDE.md): make the USB stick, start RIVEN (nothing
  on your PC changes), tick off what works, and save a problem report onto the stick.
- Check [known issues](beta/KNOWN-ISSUES.md) first, so your time goes into what we don't know yet.
- Different hardware is the most valuable thing you can bring: other brands of laptop, Intel or
  AMD graphics, older NVIDIA cards, unusual Wi-Fi cards, several monitors.
- The beta programme on Discord gives testers a private space and early builds:
  [docs/community/BETA_TESTING.md](docs/community/BETA_TESTING.md).

### 2. Report bugs

- Open an issue with the **Bug report** form, one problem per issue. The form asks for the
  version, how you ran RIVEN, your hardware, and the steps to make it happen again.
- Attach the `riven-reports` zip from the stick if you can, **after** checking it for anything
  private (the quick-facts file and the screenshot can show your Wi-Fi network's name).
- **Security problems are never reported in public.** See [SECURITY.md](SECURITY.md).

### 3. Suggest features

Open an issue with the **Feature request** form. Start with the problem, then the idea. Look at
[docs/RIVEN_FEATURES.md](docs/RIVEN_FEATURES.md) and [ROADMAP.md](ROADMAP.md) first: it may
already be built or planned.

### 4. Improve the documentation

Unclear steps, missing brands in the boot-key table, wrong screenshots, typos: documentation
fixes are welcome and easy to review. Keep the existing tone: plain words, short sentences, and
only claims that are true today.

### 5. Code

Code contributions are welcome too, but please **open an issue first** for anything bigger than a
small fix, so we can agree on the approach before you spend time on it. Read the licence note at
the end of this page before contributing code.

## Building RIVEN

RIVEN is built on Linux; on Windows that means WSL2. The [README](README.md#build) lists every
build stage, and [docs/dev-environment.md](docs/dev-environment.md) explains the build host,
the host packages and running stages from PowerShell. In short:

```bash
build/riven-build env-check
sudo -E build/riven-build desktop        # kernel, packages, repository, image and ISO in order
sudo -E build/riven-build test-desktop   # boot it to the desktop in QEMU (BIOS + UEFI)
```

To try a build: [docs/TESTING-VIRTUALBOX.md](docs/TESTING-VIRTUALBOX.md) (virtual machine) or
[docs/REAL-HARDWARE.md](docs/REAL-HARDWARE.md) (USB stick on a real PC).

**Run one heavy build stage at a time.** Kernel, image and ISO stages use a lot of memory and
disk; running two at once on an ordinary PC gets one of them killed. Close large programs first.

## Repository conventions

These keep the project honest and buildable. Pull requests are checked against them (the pull
request template has the list).

- **CHANGELOG.md**: every user-visible change gets an entry under the version in progress. Say
  what changed and, for fixes, what the cause was.
- **DECISIONS.md**: every major technical choice gets a numbered entry (`D-0xx`) with the
  context, the alternatives considered, the choice and why. Superseded decisions stay, marked
  as superseded.
- **docs/RIVEN_FEATURES.md** (the honesty rule): a feature is **built** only when it is in the
  source tree, compiled, its page or app opened without errors and its tests pass. Otherwise it
  is **next**, or "built (untested)" with the reason. The same goes for CHECKLIST.md and
  BUILD_STATUS.md: nothing is marked tested because its UI exists. Never describe something as
  working on real hardware unless it was seen working on real hardware.
- **Brand test**: RIVEN was renamed from an earlier project name, and that name must not come
  back. Run `bash tests/brand/no-*-left.sh` before committing; it fails on any mention
  outside the history files.
- **Executable scripts**: the source tree lives on a Windows drive, so file modes are set at
  packaging time, not in git. A new script under `desktop/rootfs` that must run has to be added
  to the executable list in `packages/riven/debian/install-extra.sh`. The build fails if a
  script in `usr/lib/riven` starts with `#!` but is missing from that list.
- **Privacy**: a change that adds or changes a network connection RIVEN makes must update the
  table in [PRIVACY_CHARTER.md](PRIVACY_CHARTER.md) in the same change. Nothing is sent anywhere
  without the user asking.
- **Design**: colours, type and motion come from the tokens in `themes/<theme>/tokens.json`;
  [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) explains them.
- **No secrets or personal data** in code, tests, logs or screenshots: no keys, tokens or
  passwords, and no real names, Wi-Fi network names, addresses or serial numbers.
- **Spelling and naming**: British spelling (colour, licence, behaviour); the project name is
  written **RIVEN** in capitals.

## Commit messages

Look at `git log` for examples. A commit message is one plain-English line that says what
changed, often starting with the area and a colon, and with the cause or the test that found it
where that helps:

```
Weather: fix abort (Qt 6.8 particle system rejects emitters added at runtime): six static CardHit items
install-extra: fail the build when a usr/lib/riven script is not marked executable
Fix from VM test: DockWeather and focus-timer properties clashed with Item anchors (dock failed to load)
```

Keep one logical change per commit.

## Pull requests

1. Fork the repository and create a branch from the current release branch.
2. Make the change, with tests where the area has them (`tests/<area>/`).
3. Run the checks that apply (unit tests, the brand test, and the build stages your change
   touches) and say in the pull request what actually ran.
4. Open the pull request and fill in the template.

## Licence

The repository does not contain a licence file yet; choosing a licence for RIVEN's own code is
an open decision for the project owner (see the launch checklist in
[beta/README.md](beta/README.md)). Until one is published, please ask in an issue before
contributing code, so it is clear under which terms your contribution would be used. Software
that RIVEN ships from Debian and other projects keeps its own licence (for Debian packages, in
`/usr/share/doc/<package>/copyright`).
