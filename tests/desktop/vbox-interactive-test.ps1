# RIVEN VirtualBox walk-through with 3D acceleration (VMSVGA), driven like a user:
# boots the default GRUB entry, signs in on the login screen with Enter, opens a
# terminal with Ctrl+Alt+T, runs diagnostics there (renderer, effects, shortcut
# config), then tries the launcher via D-Bus and via the Windows key, and quick
# settings via Meta+A. Screenshots of every step go to
# out/test-results/vbox-walkthrough/. Verdicts come from reading them; this script
# does not declare a pass by itself.
#
#   .\tests\desktop\vbox-interactive-test.ps1 [-Iso path] [-BootWaitSec 150]
param(
    [string]$Iso = (Join-Path $PSScriptRoot "..\..\out\riven-0.2.0-dev-x86_64.iso"),
    [int]$BootWaitSec = 150
)
# VBoxManage prints progress to stderr; that must not abort the walk-through.
$ErrorActionPreference = "Continue"
$vbox = "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe"
$vm = "RIVEN-test"
$out = Join-Path $PSScriptRoot "..\..\out\test-results\vbox-walkthrough"
New-Item -ItemType Directory -Force $out | Out-Null
$out = (Resolve-Path $out).Path
Get-ChildItem $out -Filter *.png -ErrorAction SilentlyContinue | Remove-Item

function VB { & $vbox @args 2>&1 | Out-Null }
function Shot($name) { VB controlvm $vm screenshotpng (Join-Path $out "$name.png"); Write-Output "shot: $name" }
function Keys([string[]]$codes) { VB controlvm $vm keyboardputscancode @codes }
function TypeText([string]$text) { VB controlvm $vm keyboardputstring $text }
function Enter { Keys @("1c", "9c") }
function Escape { Keys @("01", "81") }
function Meta { Keys @("e0", "5b", "e0", "db") }

if (-not ((& $vbox list vms) -match "`"$vm`"")) { throw "VM $vm does not exist; run vbox-desktop-test.ps1 once to create it" }
VB storageattach $vm --storagectl SATA --port 0 --device 0 --type dvddrive --medium (Resolve-Path $Iso).Path
VB startvm $vm --type headless
try {
    Start-Sleep $BootWaitSec;  Shot "01-login-screen"
    Enter;  Start-Sleep 50;     Shot "02-desktop-after-login"
    Keys @("1d", "38", "14", "94", "b8", "9d"); Start-Sleep 15; Shot "03-terminal-ctrl-alt-t"   # Ctrl+Alt+T
    TypeText "clear; qdbus6 org.kde.KWin /KWin supportInformation | grep -E 'Compositing Type|OpenGL renderer|Animations'; echo EFFECTS: `$(qdbus6 org.kde.KWin /Effects org.kde.kwin.Effects.loadedEffects | tr '\n' ' '); grep -h -A1 ModifierOnly /etc/xdg/kwinrc ~/.config/kwinrc 2>/dev/null"
    Enter;  Start-Sleep 6;      Shot "04-diagnostics"
    TypeText "busctl --user call org.riven.Shell /Shell org.riven.Shell toggleLauncher"
    Enter;  Start-Sleep 6;      Shot "05-launcher-via-dbus"
    Escape; Start-Sleep 3
    # Windows key alone, held ~300 ms like a real press (KWin modifier-only shortcut)
    Keys @("e0", "5b"); Start-Sleep -Milliseconds 300; Keys @("e0", "db"); Start-Sleep 6; Shot "06-launcher-via-meta-key"
    Escape; Start-Sleep 3
    Keys @("e0", "5b", "1f", "9f", "e0", "db"); Start-Sleep 6; Shot "06b-launcher-via-meta-s"     # Meta+S
    Escape; Start-Sleep 3
    Keys @("e0", "5b", "11", "91", "e0", "db"); Start-Sleep 6; Shot "06c-overview-meta-w"         # Meta+W
    Escape; Start-Sleep 3
    Keys @("e0", "5b", "1e", "9e", "e0", "db"); Start-Sleep 6; Shot "07-quick-settings-meta-a"   # Meta+A
}
finally {
    VB controlvm $vm poweroff
}
