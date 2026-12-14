# RIVEN Move

Open **Control Center → RIVEN Move** in installed RIVEN. Use **From this disk** to review a Windows user on the same PC or **From a drive** for a backup. Review the plan before starting. Windows files stay on the source. There is no need to erase a Windows partition to migrate.

## What to choose

1. Pick the user folder, then check the space estimate. If Windows cannot be opened, stop and check the drive from Windows. Download cloud-only items before copying them.
2. **Select scanned folders** includes folders with complete scans. Use **Files only** to clear app and settings selections. Files marked **Link** remain on the original disk, which must stay available. Large images, archives and games can also remain linked. Look for the note on each folder.
3. Search the app list by either name. **Select direct matches** applies to the search results. Replacements and community clients need individual review. **Use Flathub** controls whether Flatpak selections are included. A program already installed on RIVEN starts unchecked.
4. **Needs manual setup** lists unmatched Windows Start menu entries. Copy the checklist before leaving the review. Some shortcuts are utilities rather than apps. Some Windows programs have no Linux equivalent.
5. Choose **Move selected** and read the results. You can retry failed app installations without copying your folders again. Use **Copy results** to keep a summary. Local moves also write the latest results to `~/.local/state/riven/move/last-move.json`.
6. Open the browser you normally use. Sign in through its own settings and choose the sync categories you want. Only data already available through that service can return this way. Expect to sign in to websites again. Keep your old device available for account verification.

## What the new version does

- **Windows folders.** The usual Desktop, Documents, Downloads, Pictures, Music, Videos and OneDrive folders, plus Saved Games, Contacts, Favorites, 3D Objects, Projects, Dropbox, Google Drive, separate OneDrive work or school folders, and common documents and media directly in your Windows user directory. Choose another backup folder separately for a custom location. Only local files are available.
- **Local copies.** Personal files are written to temporary siblings and compared using SHA-256 before the final name appears. Identical files are skipped. Conflicts get separate names. A repeat scan can subtract verified duplicates from the storage estimate. Large scans may only check some duplicates, so the estimate can be high. The free-space reserve is 5 GiB or 10% of the filesystem, whichever is greater. Package download sizes are separate.
- **Apps.** RIVEN uses a bundled catalog to reinstall Linux versions from Debian or Flathub and offer alternatives, web links and Gaming Center instructions. Move does not turn a Windows program directory into an installed Linux app. Licenses, cloud-only data, game saves outside selected folders and app-specific settings may need their own setup.
- **Privacy.** The new default selection is limited to personal folders, supported bookmarks, fonts and wallpaper, plus selected app matches. Files-only mode is available. Review your own documents for sensitive material before copying. The enhanced migration flow does not restore signed-in web sessions.

## Development checks

Run `python3 -m pytest -q tests/move/test_move_upgrade.py` under Linux with pytest. Tests use temporary files and simulated app installers. The full project build also runs desktop unit tests. Real-PC installation and third-party app availability require separate verification.
