# RIVEN Move sender for Windows. Your RIVEN computer made this script for this transfer only:
# it lists what can be moved, waits for you to choose on the RIVEN computer, then sends just that,
# directly over your home network. Nothing is installed and nothing is sent anywhere else.
# Uses only what Windows 10 (1803) and 11 include: PowerShell, tar.exe and curl.exe.
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'
$Base = '@@BASE@@'
$ItemsText = @'
@@ITEMS_WINDOWS@@
'@
$Auto = [bool]$env:RIVEN_MOVE_AUTO
$HomeDir = $env:USERPROFILE
$Skip = @('cache2','startupCache','crashes','minidumps','datareporting','saved-telemetry-pings','shader-cache','safebrowsing','lock','parent.lock','GPUCache','Code Cache','Cache')

function Say($t) { Write-Host "  $t" }
function Ask($t) { if (-not $Auto) { Read-Host "  $t" | Out-Null } }

Write-Host ""
Say "RIVEN Move - sending from this PC to your RIVEN computer"
Write-Host ""
if (-not (Get-Command tar.exe -ErrorAction SilentlyContinue) -or -not (Get-Command curl.exe -ErrorAction SilentlyContinue)) {
    Say "This needs Windows 10 (version 1803) or newer."; return
}
if (Get-Process firefox, chrome, msedge, brave, thunderbird -ErrorAction SilentlyContinue) {
    Ask "Please close Firefox, Chrome, Edge, Brave and Thunderbird, then press Enter"
}

function Scan {
    $found = @{}
    foreach ($line in ($ItemsText -split "`r?`n")) {
        if (-not $line.Trim()) { continue }
        $id, $group, $kind, $rel, $pat = $line.Split('|')
        $full = Join-Path $HomeDir ($rel -replace '/', '\')
        $list = New-Object System.Collections.Generic.List[string]
        switch ($kind) {
            'dir'  { if ((Test-Path -LiteralPath $full -PathType Container) -and -not ((Get-Item -LiteralPath $full -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) { $list.Add($rel) } }
            'file' { if (Test-Path -LiteralPath $full -PathType Leaf) { $list.Add($rel) } }
            'bookmarks' {
                if (Test-Path -LiteralPath $full -PathType Container) {
                    if (Test-Path -LiteralPath (Join-Path $full 'Bookmarks') -PathType Leaf) { $list.Add("$rel/Bookmarks") }
                    foreach ($d in Get-ChildItem -LiteralPath $full -Directory -Force -ErrorAction SilentlyContinue) {
                        if (Test-Path -LiteralPath (Join-Path $d.FullName 'Bookmarks') -PathType Leaf) { $list.Add("$rel/$($d.Name)/Bookmarks") }
                    }
                }
            }
            'glob' {
                if (Test-Path -LiteralPath $full -PathType Container) {
                    foreach ($f in Get-ChildItem -LiteralPath $full -File -Force -ErrorAction SilentlyContinue) {
                        if ($f.Name -match $pat) { $list.Add("$rel/$($f.Name)") }
                    }
                }
            }
        }
        if ($list.Count) {
            if (-not $found.ContainsKey($id)) { $found[$id] = New-Object System.Collections.Generic.List[string] }
            foreach ($p in $list) { $found[$id].Add($p) }
        }
    }
    return $found
}

$found = Scan
if ($found.ContainsKey('browser.chromium') -and -not $found.ContainsKey('passwords.export') -and -not $Auto) {
    Say "Passwords saved in Chrome, Edge or Brave can come too:"
    Say "in the browser open Settings > Passwords > Export passwords and save the file in Downloads."
    Ask "Press Enter when done (or just press Enter to skip)"
    $found = Scan
}

Say "Looking at what is on this PC (big folders take a moment)..."
$items = @()
foreach ($id in $found.Keys) {
    $bytes = [int64]0
    foreach ($p in $found[$id]) {
        $full = Join-Path $HomeDir ($p -replace '/', '\')
        if (Test-Path -LiteralPath $full -PathType Leaf) { $bytes += (Get-Item -LiteralPath $full -Force).Length }
        else { $s = (Get-ChildItem -LiteralPath $full -Recurse -Force -File -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum; if ($s) { $bytes += [int64]$s } }
    }
    $items += @{ id = $id; bytes = $bytes; paths = @($found[$id]) }
}

$keys = 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*'
$apps = @(Get-ItemProperty $keys -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName } | ForEach-Object { $_.DisplayName })
$apps += @(Get-ChildItem "$env:APPDATA\Microsoft\Windows\Start Menu\Programs", "$env:ProgramData\Microsoft\Windows\Start Menu\Programs" -Recurse -Filter *.lnk -ErrorAction SilentlyContinue | ForEach-Object { $_.BaseName })
try { $apps += @(Get-AppxPackage -ErrorAction Stop | ForEach-Object { ($_.Name -split '\.')[-1] }) } catch { }
$apps = @($apps | Sort-Object -Unique | Select-Object -First 3000)

# Wi-Fi: count the saved networks (exported without passwords, then deleted again)
$wifiCount = 0
$probe = Join-Path $env:TEMP ("riven-move-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $probe -Force | Out-Null
& netsh.exe wlan export profile "folder=$probe" 2>$null | Out-Null
$wifiCount = @(Get-ChildItem -LiteralPath $probe -Filter *.xml -ErrorAction SilentlyContinue).Count
Remove-Item -LiteralPath $probe -Recurse -Force -ErrorAction SilentlyContinue

$manifest = @{ os = 'windows'; host = $env:COMPUTERNAME; user = $env:USERNAME; items = $items; apps = $apps; wifi = $wifiCount }
$json = ConvertTo-Json -InputObject $manifest -Depth 6 -Compress
try {
    Invoke-RestMethod -Method Post -Uri "$Base/manifest" -Body ([Text.Encoding]::UTF8.GetBytes($json)) -ContentType 'application/json; charset=utf-8' | Out-Null
} catch {
    Say "Could not reach your RIVEN computer. Is RIVEN Move still open there, and are both on the same network?"; return
}
Say "Connected. Now choose what to move on your RIVEN computer, then press Move."

$plan = $null
for ($i = 0; $i -lt 900; $i++) {
    try { $plan = Invoke-RestMethod -Uri "$Base/plan" } catch { $plan = $null }
    if ($plan -and $plan.state -eq 'go') { break }
    if ($plan -and $plan.state -eq 'cancel') { Say "Cancelled on the RIVEN computer."; return }
    Start-Sleep -Seconds 2
}
if (-not $plan -or $plan.state -ne 'go') { Say "Gave up waiting (30 minutes)."; return }

function Send-Tar($id, $root, [string[]]$paths, [string[]]$exclude) {
    # tar.exe | curl.exe through cmd.exe: PowerShell 5 pipes would corrupt binary data.
    $q = { param($s) '"' + ($s -replace '%', '%%') + '"' }
    $ex = ($exclude | ForEach-Object { '--exclude ' + (& $q $_) }) -join ' '
    $ps = ($paths | ForEach-Object { & $q $_ }) -join ' '
    $cmdFile = Join-Path $env:TEMP ("riven-move-" + [guid]::NewGuid().ToString('N') + ".cmd")
    $body = "@echo off`r`nchcp 65001 >nul`r`ntar -c -f - -C " + (& $q $root) + " $ex $ps 2>nul | curl.exe -sS --fail -T - " + (& $q "$Base/item/$id") + " >nul`r`nexit /b %errorlevel%`r`n"
    [IO.File]::WriteAllText($cmdFile, $body, (New-Object Text.UTF8Encoding $false))
    & cmd.exe /d /c "`"$cmdFile`""
    $ok = ($LASTEXITCODE -eq 0)
    Remove-Item -LiteralPath $cmdFile -Force -ErrorAction SilentlyContinue
    return $ok
}

$errors = @()
foreach ($id in @($plan.items)) {
    if ($id -eq 'settings.wifi') {
        Say "Sending Wi-Fi networks (Windows asks once: this reads their passwords)..."
        $wt = Join-Path $env:TEMP ("riven-move-" + [guid]::NewGuid().ToString('N'))
        $dir = Join-Path $wt 'wifi'
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
        try {
            Start-Process -FilePath netsh.exe -ArgumentList @('wlan', 'export', 'profile', 'key=clear', "folder=`"$dir`"") -Verb RunAs -Wait -WindowStyle Hidden -ErrorAction Stop
        } catch {
            Say "Without administrator permission only networks without passwords can come."
            & netsh.exe wlan export profile "folder=$dir" 2>$null | Out-Null
        }
        if (-not (Send-Tar $id $wt @('wifi') @())) { $errors += "Wi-Fi networks could not be sent" }
        Remove-Item -LiteralPath $wt -Recurse -Force -ErrorAction SilentlyContinue   # the files held Wi-Fi passwords
        continue
    }
    if (-not $found.ContainsKey($id)) { continue }
    Say "Sending $id..."
    $ex = @(); if ($id -like 'browser.*' -or $id -like 'mail.*' -or $id -like 'settings.*') { $ex = $Skip }
    if (-not (Send-Tar $id $HomeDir @($found[$id]) $ex)) { $errors += "$id could not be sent completely" }
}
$doneBody = ConvertTo-Json -InputObject @{ errors = @($errors) } -Compress
try { Invoke-RestMethod -Method Post -Uri "$Base/done" -Body ([Text.Encoding]::UTF8.GetBytes($doneBody)) -ContentType 'application/json' | Out-Null } catch { }
if ($found.ContainsKey('passwords.export') -and -not $Auto) {
    $a = Read-Host "  Delete the exported password file from this PC now? [Y/n]"
    if ($a -notmatch '^[nN]') { foreach ($p in $found['passwords.export']) { Remove-Item -LiteralPath (Join-Path $HomeDir ($p -replace '/', '\')) -Force -ErrorAction SilentlyContinue }; Say "Deleted." }
}
Say "Done. Your RIVEN computer is putting everything in place."
