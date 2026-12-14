# RIVEN desktop test in VirtualBox (Windows host), with 3D acceleration (VMSVGA),
# so KWin and RIVEN Shell run on a real OpenGL path: blur, shader wallpaper, effects.
#
#   .\tests\desktop\vbox-desktop-test.ps1 [-Firmware bios|efi] [-Iso path] [-TimeoutSec 900]
#
# The VM "RIVEN-test" is created on first use and reused; only its DVD changes.
# The script waits for the themed GRUB menu (keeping that frame as evidence) and
# selects the "automated desktop test" entry (More options submenu) with the arrow keys. The in-guest
# probe writes results to the serial port, which VirtualBox logs to a file.
param(
    [ValidateSet("bios", "efi")][string]$Firmware = "bios",
    [string]$Iso = (Join-Path $PSScriptRoot "..\..\out\riven-0.3.0-rc1-x86_64.iso"),
    [int]$TimeoutSec = 900
)
# VBoxManage prints progress on stderr; failures are caught by exit codes (VBM).
$ErrorActionPreference = "Continue"
$vbox = "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe"
$vm = "RIVEN-test"
$iso = (Resolve-Path $Iso).Path
$results = Join-Path $PSScriptRoot "..\..\out\test-results\vbox-$Firmware"
New-Item -ItemType Directory -Force $results | Out-Null
$results = (Resolve-Path $results).Path
$serial = Join-Path $results "serial.log"
if (Test-Path $serial) { Remove-Item $serial -Force }

function VBM { & $vbox @args; if ($LASTEXITCODE -ne 0) { throw "VBoxManage $($args -join ' ') failed ($LASTEXITCODE)" } }

$exists = (& $vbox list vms) -match "`"$vm`""
if (-not $exists) {
    VBM createvm --name $vm --ostype Debian_64 --register
    VBM modifyvm $vm --memory 3072 --cpus 4 --graphicscontroller vmsvga --vram 128 --accelerate-3d on `
        --nic1 nat --audio-driver null --audio-enabled on --usb-xhci on --mouse usbtablet --boot1 dvd --boot2 none
    VBM storagectl $vm --name SATA --add sata --controller IntelAhci --portcount 2
}
$state = (& $vbox showvminfo $vm --machinereadable | Select-String '^VMState=').ToString()
if ($state -match 'running|paused') { VBM controlvm $vm poweroff; Start-Sleep 3 }
VBM modifyvm $vm --firmware $Firmware --uart1 0x3F8 4 --uart-mode1 file $serial
VBM storageattach $vm --storagectl SATA --port 0 --device 0 --type dvddrive --medium $iso
# Remove the SMBIOS string earlier versions of this script set (no longer used).
foreach ($root in "VBoxInternal/Devices/pcbios/0/Config", "VBoxInternal/Devices/efi/0/Config") { & $vbox setextradata $vm "$root/DmiOEMVBoxVer" 2>&1 | Out-Null }

$start = Get-Date
VBM startvm $vm --type headless
$result = "TIMEOUT"; $shots = @{}; $keysDone = 0

# GRUB: wait for the themed menu (a broken theme never gets this large), then
$grubOk = $false
$probe = Join-Path $results "grub-probe.png"
for ($i = 0; $i -lt 60 -and -not $grubOk; $i++) {
    & $vbox controlvm $vm screenshotpng $probe 2>&1 | Out-Null
    if ((Test-Path $probe) -and (Get-Item $probe).Length -gt 60000) {
        Move-Item -Force $probe (Join-Path $results "grub-menu.png")
        # Down x2 -> "More options", Enter, Down x3 -> "RIVEN · automated desktop test", Enter.
        function Down { & $vbox controlvm $vm keyboardputscancode e0 50 e0 d0 2>&1 | Out-Null; Start-Sleep -Milliseconds 300 }
        function Enter { & $vbox controlvm $vm keyboardputscancode 1c 9c 2>&1 | Out-Null; Start-Sleep -Milliseconds 800 }
        Down; Down; Enter; Down; Down; Down
        & $vbox controlvm $vm screenshotpng (Join-Path $results "grub-submenu.png") 2>&1 | Out-Null
        Enter
        $grubOk = $true
    } else { Start-Sleep 1 }
}
if (Test-Path $probe) { Remove-Item $probe -Force }
if (-not $grubOk) { $result = "NO-GRUB-MENU"; $TimeoutSec = 0 }
while (((Get-Date) - $start).TotalSeconds -lt $TimeoutSec) {
    Start-Sleep 3
    if (-not (Test-Path $serial)) { continue }
    $text = Get-Content $serial -Raw -ErrorAction SilentlyContinue
    if (-not $text) { continue }
    # Keys the in-guest probe asks for (QEMU key names; the lock-screen test needs Enter).
    $keyLines = [regex]::Matches($text, 'riven: (KEYS|TYPE) ([^
]+)')
    for ($i = $keysDone; $i -lt $keyLines.Count; $i++) {
        $kind = $keyLines[$i].Groups[1].Value; $arg = $keyLines[$i].Groups[2].Value
        if ($kind -eq "TYPE") { & $vbox controlvm $vm keyboardputstring $arg 2>&1 | Out-Null }
        else {
            foreach ($k in $arg.Split(" ")) {
                $codes = @{ "ret" = @("1c", "9c"); "tab" = @("0f", "8f"); "esc" = @("01", "81") }[$k]
                if ($codes) { & $vbox controlvm $vm keyboardputscancode @codes 2>&1 | Out-Null }
            }
        }
    }
    $keysDone = $keyLines.Count
    foreach ($m in [regex]::Matches($text, 'riven: SHOT ([a-z0-9-]+)')) {
        $name = $m.Groups[1].Value
        if (-not $shots.ContainsKey($name)) {
            & $vbox controlvm $vm screenshotpng (Join-Path $results "tour-$name.png") | Out-Null
            $shots[$name] = $true
        }
    }
    if ($text -match 'RIVEN_DESKTOP_OK') { $result = "PASS"; break }
    if ($text -match 'RIVEN_DESKTOP_FAIL') { $result = "FAIL"; break }
}
& $vbox controlvm $vm screenshotpng (Join-Path $results "final.png") | Out-Null
& $vbox controlvm $vm poweroff | Out-Null
$elapsed = [int]((Get-Date) - $start).TotalSeconds
if (Test-Path $serial) {
    Select-String -Path $serial -Pattern 'riven: (DESKTOP|VERSION|STATE|KWIN|NOTIFY|MEM|LOCK|REPORT|RESULT|SHELL-LOG warnings|PLYMOUTH)' | ForEach-Object { "  " + ($_.Line -replace '^.*riven: ', '') }
}
$line = "$(Get-Date -Format s) mode=vbox-$Firmware result=$result seconds=$elapsed"
Add-Content -Path (Join-Path $results "..\history-vbox.log") -Value $line
Write-Output $line
if ($result -ne "PASS") { exit 1 }
