# Windows convenience wrapper: runs build/riven-build inside WSL.
#   .\build\riven-build.ps1 all
#   $env:RIVEN_WSL_DISTRO = "Ubuntu"; .\build\riven-build.ps1 env-check
# Desktop-track stages need root (chroot, bind mounts, mmdebstrap); WSL can start
# them as root directly, so no sudo password is involved.
param([Parameter(ValueFromRemainingArguments = $true)][string[]]$BuildArgs)

$distro = if ($env:RIVEN_WSL_DISTRO) { $env:RIVEN_WSL_DISTRO } else { "kali-linux" }
$rootStages = @("sdk", "kernel-desktop", "shell", "packages", "rootfs-desktop", "image-desktop", "iso-desktop", "desktop", "test-desktop", "clean")
$user = if ($BuildArgs.Count -gt 0 -and $rootStages -contains $BuildArgs[0]) { @("-u", "root") } else { @() }
$script = (wsl.exe -d $distro -e wslpath -a (Join-Path $PSScriptRoot "riven-build")).Trim()
wsl.exe -d $distro @user -e bash $script @BuildArgs
exit $LASTEXITCODE
