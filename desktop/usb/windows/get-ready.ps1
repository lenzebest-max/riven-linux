# RIVEN: get this Windows PC ready to sit next to RIVEN (dual boot) and to move your things over.
# Nothing is deleted and nothing is sent anywhere. Each step asks first and can be undone.
$ErrorActionPreference = 'Continue'

function Say($t, $c = 'Gray') { Write-Host "  $t" -ForegroundColor $c }
function Head($t) { Write-Host ""; Write-Host "  $t" -ForegroundColor Magenta; Write-Host ("  " + ('-' * $t.Length)) -ForegroundColor DarkMagenta }
function YesNo($q) { $a = Read-Host "  $q [Y/n]"; return ($a -eq '' -or $a -match '^[yYjJ]') }

# Admin rights are needed to turn off Fast Startup and to read the BitLocker state.
$admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $admin) {
    Start-Process powershell.exe -Verb RunAs -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`""
    return
}

Clear-Host
Write-Host ""
Write-Host "  RIVEN - get Windows ready" -ForegroundColor White
Say "Three quick checks so RIVEN can be installed next to Windows and bring your files over."

Head "1. Space for RIVEN"
$c = Get-Volume -DriveLetter C
$free = [math]::Round($c.SizeRemaining / 1GB)
if ($free -ge 60) { Say "Drive C: has $free GB free. RIVEN needs 40 GB or more; 80 GB or more is comfortable." Green }
else { Say "Drive C: has only $free GB free. RIVEN needs at least 40 GB: free up space first." Yellow }

Head "2. BitLocker"
$bl = (manage-bde -status C: 2>$null) -join "`n"
if (-not $bl) {
    Say "Could not check (manage-bde did not answer). If Settings > Privacy & security shows 'Device encryption: On', turn it off first." Yellow
} elseif ($bl -notmatch 'Fully Decrypted') {
    Say "Drive C: is encrypted with BitLocker." Yellow
    Say "The installer cannot make room on an encrypted drive, and RIVEN Move cannot read it."
    Say "To keep it simple: Settings > Privacy & security > Device encryption (or BitLocker) > Turn off,"
    Say "wait until it says 'Fully decrypted', then run this again. Your files stay where they are."
} else { Say "Drive C: is not encrypted. Good." Green }

Head "3. Fast Startup"
Say "Windows 'Fast Startup' leaves drive C: half-asleep when you shut down. Then RIVEN cannot"
Say "make room next to Windows or read your files. Turning it off makes Windows start a few"
Say "seconds slower, nothing else. (Undo later with:  powercfg /h on)"
if (YesNo "Turn off Fast Startup now?") {
    powercfg /h off
    if ($LASTEXITCODE -eq 0) { Say "Fast Startup is off." Green } else { Say "That did not work; try again from an administrator window." Yellow }
}

Head "4. Passwords saved in Chrome or Edge (optional)"
Say "Chrome and Edge lock their saved passwords to Windows, so no other system can read them."
Say "Export them once and RIVEN Move puts them into Firefox, then wipes the export file:"
Say "  Edge:   Settings > Passwords > ... (more) > Export passwords"
Say "  Chrome: Settings > Passwords > Export passwords"
Say "Save the file in Downloads (any name with 'password' in it). Firefox passwords move on their own."
if (YesNo "Open Edge's password page now?") { Start-Process "msedge.exe" "edge://wallet/passwords" -ErrorAction SilentlyContinue }

Head "Next"
Say "1. Leave the RIVEN USB stick plugged in and restart the PC."
Say "2. While it starts, press F8 (ASUS boards; others: F12, F11 or Esc) for the boot menu and pick"
Say "   'UEFI: ...' with the USB stick's name."
Say "3. In RIVEN, open 'Install RIVEN' and choose 'Install alongside' Windows. Drag the divider to"
Say "   decide how much space each gets."
Say "4. From then on, every time the PC starts you get a menu: RIVEN, or 'Windows Boot Manager'."
Say "   Use the arrow keys within 3 seconds; if you do nothing, RIVEN starts."
Say "5. The first time RIVEN starts, Welcome offers to bring your files, browser, passwords and apps"
Say "   over from Windows (RIVEN Move). One click."
Write-Host ""
Read-Host "  Press Enter to close"
