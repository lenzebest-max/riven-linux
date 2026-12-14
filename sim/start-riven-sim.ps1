# Starts the RIVEN simulator inside WSL and opens it in the default browser.
# Keep this window open while you use the simulator; Ctrl+C stops it (and the VM).
$distro = if ($env:RIVEN_WSL_DISTRO) { $env:RIVEN_WSL_DISTRO } else { "kali-linux" }
$script = (wsl.exe -d $distro -e wslpath -a (Join-Path $PSScriptRoot "riven-sim")).Trim()
Start-Job { Start-Sleep -Seconds 4; Start-Process "http://localhost:7700/" } | Out-Null
wsl.exe -d $distro -e bash $script
