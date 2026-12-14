# Windows applications on RIVEN

Open a Windows installer or program in Files, or run `/usr/lib/riven/riven-run-windows "Program Setup.exe"`. Extra arguments are forwarded. The launcher uses Wine's msiexec for MSI packages, cmd for BAT and CMD scripts, and Wine start for executables and shortcuts.

The shared Wine environment lives in `~/.local/share/riven/wine`. Set WINEPREFIX to a separate absolute directory for an app that needs different libraries. Gaming Center offers an optional media pack for 32-bit and 64-bit playback. Steam games can use Proton.

Compatibility varies by application and version. Windows drivers, anti-cheat, DRM and some required runtimes can prevent an app from working. Only launch software you trust.

Run `bash tests/gaming/launch-windows.sh` from the repository root for a routing test with fake Wine commands. Real playback, installation and game compatibility need testing on RIVEN.
