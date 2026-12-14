#!/usr/bin/env bash
# Stage 55 — the RIVEN desktop image (live root filesystem).
#
#   base rootfs (stage 50) + Debian packages added to the list since
#   + RIVEN's packages from RIVEN's signed repository (stage 48): kernel, shell, Control
#     Center, session, themes, recovery, report, installer, live and test hooks
#   + live user, services, initramfs with live-boot and Plymouth
#
# Everything RIVEN-specific arrives as a .deb through apt, exactly as updates will, so the
# image and installed systems are kept current by apt (D-029).
#
# Output: $RIVEN_STAGING/desktop/image (+ image.kernel), $RIVEN_OUT/riven-desktop.packages
source "$(dirname "${BASH_SOURCE[0]}")/../lib/common.sh"
source "$RIVEN_ROOT/build/lib/sdk.sh"
require_root image-desktop
ensure_dirs

BASE="$RIVEN_STAGING/desktop/base-rootfs"
IMG="$RIVEN_STAGING/desktop/image"
REPO="${RIVEN_REPO_DIR:-$RIVEN_WORK/repo}"
[[ -x "$BASE/usr/bin/apt-get" ]] || die "no base rootfs — run: riven-build rootfs-desktop"
[[ -f "$REPO/dists/$RIVEN_REPO_SUITE/InRelease" ]] || die "no RIVEN repository at $REPO — run: riven-build repo"

img_mounts() { findmnt -rn -o TARGET | awk -v p="$IMG/" 'index($0, p) == 1' | sort -r; }
img_umount() {
  local m
  # findmnt -r escapes spaces as \x20; decode before unmounting.
  while read -r m; do
    [[ -n "$m" ]] && mountpoint -q "$(printf '%b' "$m")" && { umount -l "$(printf '%b' "$m")" || warn "could not unmount $m"; }
  done < <(img_mounts)
  return 0
}
img_umount
[[ -z "$(img_mounts)" ]] || die "something is still mounted under $IMG; refusing to delete it"
trap img_umount EXIT
in_img() {
  chroot "$IMG" /usr/bin/env -i PATH=/usr/sbin:/usr/bin:/sbin:/bin HOME=/root LC_ALL=C.UTF-8 \
    DEBIAN_FRONTEND=noninteractive SOURCE_DATE_EPOCH="$SOURCE_DATE_EPOCH" "$@"
}

log "copying base rootfs"
rm -rf --one-file-system "$IMG"
cp -a "$BASE" "$IMG"
mount -t proc proc "$IMG/proc"
# rslave: unmounting must not propagate to the host (would break WSL sessions).
mount --rbind /sys "$IMG/sys"; mount --make-rslave "$IMG/sys"
mount --rbind /dev "$IMG/dev"; mount --make-rslave "$IMG/dev"
mount -t tmpfs tmpfs "$IMG/run"
# resolv.conf is a symlink to systemd-resolved in the image; swap in the host's
# file for the build and restore the link afterwards.
resolv_link="$(readlink "$IMG/etc/resolv.conf" || true)"
rm -f "$IMG/etc/resolv.conf"
cp -f /etc/resolv.conf "$IMG/etc/resolv.conf"
# Keep services from starting inside the build chroot.
printf '#!/bin/sh\nexit 101\n' > "$IMG/usr/sbin/policy-rc.d"; chmod 755 "$IMG/usr/sbin/policy-rc.d"

# --- 1. Debian packages added to the list after the base was cached ----------------------------
mapfile -t pkgs < <(sed -e 's/#.*//' -e 's/[[:space:]]//g' "$RIVEN_ROOT/packages/riven-desktop.list" | grep -v '^$')
run_logged image-apt-update in_img apt-get update -qq
run_logged image-apt-install in_img apt-get install -y -qq --no-install-recommends "${pkgs[@]}"
# Flameshot from Debian's official trixie-backports: 12.1 (trixie main) hung under XWayland and drew the
# screen at the wrong scale on native Wayland; 13.x (Qt 6) works on KWin (VM test 2026-12-12,
# docs/maintenance/RIVEN_MAINTENANCE_LOG.md). Backports stay at Debian's default low priority, so only
# packages installed from there (flameshot, libqt-color-widgets2) follow it.
cat > "$IMG/etc/apt/sources.list.d/debian-backports.sources" <<'SRC'
Types: deb
URIs: http://deb.debian.org/debian
Suites: trixie-backports
Components: main
Signed-By: /usr/share/keyrings/debian-archive-keyring.gpg
SRC
run_logged image-apt-update-bpo in_img apt-get update -qq
run_logged image-flameshot-bpo in_img apt-get install -y -qq --no-install-recommends -t trixie-backports flameshot
in_img dpkg-query -W -f='${Version}' flameshot | grep -q '^1[3-9]\.' || die "Flameshot from trixie-backports (13 or newer) is not installed"
# Password checks (installer, passwd) fail outright without the cracklib dictionary.
compgen -G "$IMG/var/cache/cracklib/cracklib_dict.pw*" >/dev/null || in_img update-cracklib
compgen -G "$IMG/var/cache/cracklib/cracklib_dict.pw*" >/dev/null || die "cracklib dictionary missing"

# --- 2. RIVEN from RIVEN's repository (signatures verified by apt) -------------------------------
# The repository is bind-mounted read-only for the build; the image keeps the permanent
# source from riven-archive-keyring (/etc/apt/sources.list.d/riven.sources).
mkdir -p "$IMG/run/riven-repo"
mount --bind "$REPO" "$IMG/run/riven-repo"
mount -o remount,bind,ro "$IMG/run/riven-repo"
cat > "$IMG/etc/apt/sources.list.d/riven-build.sources" <<SRC
Types: deb
URIs: file:/run/riven-repo
Suites: $RIVEN_REPO_SUITE
Components: $RIVEN_REPO_COMPONENT
Architectures: amd64
Signed-By: /run/riven-repo/riven-archive-keyring.pgp
SRC
run_logged image-riven-update in_img apt-get update
riven_pkgs=(riven-desktop linux-headers-riven riven-installer riven-live riven-tests)
run_logged image-riven-install in_img apt-get install -y --no-install-recommends "${riven_pkgs[@]}"
rm -f "$IMG/etc/apt/sources.list.d/riven-build.sources"
umount "$IMG/run/riven-repo"; rmdir "$IMG/run/riven-repo"
[[ -f "$IMG/etc/apt/sources.list.d/riven.sources" && -f "$IMG/usr/share/keyrings/riven-archive-keyring.pgp" ]] \
  || die "riven-archive-keyring did not install the repository source"
for f in /usr/bin/riven-shell /usr/bin/riven-control /usr/bin/riven-report /usr/sbin/riven-recovery \
         /usr/share/plasma/look-and-feel/org.riven.desktop/contents/lockscreen/LockScreen.qml \
         /usr/share/grub/themes/riven/theme.txt /usr/share/grub/themes/riven/inter-18.pf2; do
  [[ -e "$IMG$f" ]] || die "missing after installing RIVEN packages: $f"
done
in_img dpkg-divert --list | grep -q 'os-release.*riven-base' || die "os-release is not diverted by riven-base"
grep -q '^ID=riven$' "$IMG/usr/lib/os-release" || die "os-release does not identify RIVEN"
krel="$(cd "$IMG/boot" && ls vmlinuz-*-riven* | sed 's/^vmlinuz-//' | sort -V | tail -n 1)"
[[ -n "$krel" ]] || die "no RIVEN kernel in the image"
echo "$krel" > "$RIVEN_STAGING/desktop/image.kernel"
ok "RIVEN packages installed from $REPO (kernel $krel)"

# --- 2a. LibreWolf (the browser) and NVIDIA's driver, from their makers' signed repositories --------------
# NVIDIA: Debian's free driver cannot run current GeForce cards (RTX 40/50), so without this the CPU
# draws every pixel and the desktop stutters. The open kernel module is compiled for RIVEN's kernel
# here (DKMS) and again by apt on every kernel update. On PCs without an NVIDIA card it stays unused.
NV_V=620.70.10
# The downloaded keys become trust roots for apt: only the expected primary keys are accepted
# (LibreWolf Maintainers <gpg@librewolf.net>; NVIDIA "Kitmaker (Debian 13 Trixie)", 8793F200.pub).
LIBREWOLF_KEY_FPR=662E3CDD6FE329002D0CA5BB40339DD82B12EF16
NVIDIA_KEY_FPR=02182E60104FCDC26EAE1B8597A5D4CB8793F200
tp="$IMG/tmp/thirdparty"; rm -rf "$tp"; mkdir -p "$tp"; mkdir -m 700 "$tp/gnupg"
key_fprs() { GNUPGHOME="$tp/gnupg" gpg --batch --show-keys --with-colons "$1" 2>/dev/null | awk -F: '$1 == "pub" { p = 1; next } p && $1 == "fpr" { print $10; p = 0 }'; }
curl -fsSL -o "$tp/librewolf.asc" https://repo.librewolf.net/pubkey.gpg || die "could not fetch LibreWolf's key"
curl -fsSL -o "$tp/cuda-keyring.deb" https://developer.download.nvidia.com/compute/cuda/repos/debian13/x86_64/cuda-keyring_1.1-1_all.deb \
  || die "could not fetch NVIDIA's key"
[[ "$(key_fprs "$tp/librewolf.asc")" == "$LIBREWOLF_KEY_FPR" ]] \
  || die "LibreWolf's repository key is not $LIBREWOLF_KEY_FPR (got: $(key_fprs "$tp/librewolf.asc" | tr '\n' ' '))"
cp "$tp/librewolf.asc" "$IMG/usr/share/keyrings/librewolf.asc"   # apt reads armored keys by their .asc name
dpkg-deb -x "$tp/cuda-keyring.deb" "$tp/ck"
[[ "$(key_fprs "$tp/ck/usr/share/keyrings/cuda-archive-keyring.gpg")" == "$NVIDIA_KEY_FPR" ]] \
  || die "NVIDIA's repository key is not $NVIDIA_KEY_FPR (got: $(key_fprs "$tp/ck/usr/share/keyrings/cuda-archive-keyring.gpg" | tr '\n' ' '))"
cp "$tp/ck/usr/share/keyrings/cuda-archive-keyring.gpg" "$IMG/usr/share/keyrings/nvidia-driver.gpg"
cat > "$IMG/etc/apt/sources.list.d/librewolf.sources" <<'SRC'
Types: deb
URIs: https://repo.librewolf.net
Suites: librewolf
Components: main
Architectures: amd64
Signed-By: /usr/share/keyrings/librewolf.asc
SRC
cat > "$IMG/etc/apt/sources.list.d/nvidia-driver.sources" <<'SRC'
Types: deb
URIs: https://developer.download.nvidia.com/compute/cuda/repos/debian13/x86_64/
Suites: /
Architectures: amd64 i386
Signed-By: /usr/share/keyrings/nvidia-driver.gpg
SRC
# Only the display driver comes from NVIDIA's repository (it also carries CUDA, which nobody asked for),
# kept on the version tested with RIVEN's kernel.
# The EGL platform libraries (Wayland, GBM, X) have their own version numbers and must be NVIDIA's
# newer ones (Debian 13's libnvidia-egl-gbm1 1.1.2 is too old for this driver): listed first, since apt
# uses the first record that names a package.
# A name without ":arch" pins only the native (amd64) package: the 32-bit halves need their own records,
# or apt prefers Debian's older 32-bit driver (550) and nvidia-driver-libs:i386 can't be installed.
cat > "$IMG/etc/apt/preferences.d/riven-nvidia" <<PIN
Package: libnvidia-egl-gbm1 libnvidia-egl-wayland1 libnvidia-egl-wayland21 libnvidia-egl-xcb1 libnvidia-egl-xlib1
Pin: origin developer.download.nvidia.com
Pin-Priority: 600

Package: nvidia-* libnvidia-* libegl-nvidia* libgles-nvidia* libglx-nvidia* libcuda1 libnvcuvid1 libnvoptix1 firmware-nvidia-gsp xserver-xorg-video-nvidia
Pin: version $NV_V-1
Pin-Priority: 990

Package: libnvidia-egl-gbm1:i386 libnvidia-egl-wayland1:i386 libnvidia-egl-wayland21:i386 libnvidia-egl-xcb1:i386 libnvidia-egl-xlib1:i386
Pin: origin developer.download.nvidia.com
Pin-Priority: 600

Package: nvidia-*:i386 libnvidia-*:i386 libegl-nvidia*:i386 libgles-nvidia*:i386 libglx-nvidia*:i386 libcuda1:i386 libnvcuvid1:i386
Pin: version $NV_V-1
Pin-Priority: 990

Package: *
Pin: origin developer.download.nvidia.com
Pin-Priority: 100
PIN
rm -rf "$tp"
run_logged image-thirdparty-update in_img apt-get update
# libnvcuvid1 (NVIDIA's video decoder, pulls libcuda1; only a Recommends of the driver, so not installed
# otherwise) + Debian's nvidia-vaapi-driver: hardware video decoding on GeForce cards (VA-API for
# GStreamer/VLC-style apps, NVDEC for mpv/Haruna). Pinned like the rest of the driver (riven-nvidia).
# nvidia-driver-libs:i386: NVIDIA's 32-bit GL/EGL/Vulkan libraries. Steam's client and 32-bit Proton/Wine
# games load these; with only 32-bit Mesa they fail or draw on the CPU on a GeForce card. NVIDIA's
# repository carries them in the same index (Architecture: i386), and the version pin above keeps
# both halves on $NV_V-1 (their dependencies are "= $NV_V-1"). About 250 MB installed.
run_logged image-thirdparty-install in_img apt-get install -y --no-install-recommends \
  librewolf nvidia-driver nvidia-kernel-open-dkms firmware-nvidia-gsp libnvidia-egl-wayland1 \
  libnvcuvid1 nvidia-vaapi-driver nvidia-driver-libs:i386
for p in libglx-nvidia0:amd64 libglx-nvidia0:i386 nvidia-vulkan-icd:i386; do
  [[ "$(in_img dpkg-query -W -f='${Version}' "$p" 2>/dev/null)" == "$NV_V-1" ]] \
    || die "NVIDIA package $p is not at $NV_V-1 (32-bit and 64-bit driver libraries must match; see $RIVEN_LOGS/image-thirdparty-install.log)"
done
in_img test -e /usr/lib/i386-linux-gnu/libGLX_nvidia.so.0 || die "NVIDIA's 32-bit GL library is missing (libGLX_nvidia.so.0, i386)"
run_logged image-nvidia-dkms in_img dkms autoinstall -k "$krel"
for m in nvidia nvidia-modeset nvidia-drm nvidia-uvm; do
  compgen -G "$IMG/lib/modules/$krel/updates/dkms/$m.ko*" >/dev/null \
    || die "NVIDIA module $m was not built for $krel (see $RIVEN_LOGS/image-nvidia-dkms.log)"
done
[[ -x "$IMG/usr/bin/librewolf" ]] || die "LibreWolf did not install"
# LibreWolf's policy file + RIVEN's (riven-base): LibreWolf's copy is diverted so its updates land
# beside it, and apt re-merges after every install (/etc/apt/apt.conf.d/80riven-browser-policy).
in_img dpkg-divert --package riven-base --rename \
  --divert /usr/share/librewolf/distribution/policies.librewolf.json --add /usr/share/librewolf/distribution/policies.json >/dev/null
in_img /usr/lib/riven/riven-browser-policy
grep -q '"force_installed"' "$IMG/usr/share/librewolf/distribution/policies.json" \
  && grep -q 'ublock-badware' "$IMG/usr/share/librewolf/distribution/policies.json" \
  || die "LibreWolf's policy does not carry RIVEN's uBlock Origin settings"
# NVIDIA's own settings for a smooth Wayland desktop: kernel modesetting + framebuffer, and video memory
# kept across sleep. The saved video memory goes to /var/tmp (on disk), not the driver's default /tmp:
# Debian 13's /tmp is a RAM disk of half the RAM, which a large VRAM copy can overflow and make sleep
# fail (NVIDIA README, "Configuring Power Management Support": NVreg_TemporaryFilePath).
printf 'options nvidia-drm modeset=1 fbdev=1\noptions nvidia NVreg_PreserveVideoMemoryAllocations=1 NVreg_TemporaryFilePath=/var/tmp\n' \
  > "$IMG/etc/modprobe.d/riven-nvidia.conf"
for u in nvidia-suspend nvidia-resume nvidia-hibernate; do in_img systemctl enable "$u.service" >/dev/null 2>&1 || true; done
ok "LibreWolf $(in_img dpkg-query -W -f='${Version}' librewolf) + NVIDIA $NV_V (open module built for $krel)"

# Tools the installer runs on the live system; a missing one only shows up mid-install.
for t in calamares unsquashfs rsync sfdisk mkfs.btrfs btrfs mkfs.fat mkswap blkid wipefs \
         grub-install grub-mkconfig efibootmgr os-prober snapper cryptsetup update-initramfs pkexec; do
  in_img sh -c "command -v $t" >/dev/null || die "tool missing from the image: $t"
done

# --- 2b. installer support (D-020) ---------------------------------------------------------------
# The GRUB package for the target's firmware is installed from these copies by
# the installer (works offline); only the -bin packages ship in the live image.
rm -rf "$IMG/var/cache/riven/bootloader"
mkdir -p "$IMG/var/cache/riven/bootloader/efi" "$IMG/var/cache/riven/bootloader/pc"
chroot "$IMG" sh -c 'cd /var/cache/riven/bootloader/efi && apt-get download -qq grub-efi-amd64'
chroot "$IMG" sh -c 'cd /var/cache/riven/bootloader/pc && apt-get download -qq grub-pc'
ls "$IMG"/var/cache/riven/bootloader/efi/*.deb "$IMG"/var/cache/riven/bootloader/pc/*.deb >/dev/null \
  || die "could not fetch the GRUB packages the installer needs"

# --- 3. host name (identity is packaged: riven-base's os-release and /etc/issue.d banner) ------------------
echo "riven" > "$IMG/etc/hostname"
printf '127.0.0.1\tlocalhost\n127.0.1.1\triven\n::1\t\tlocalhost ip6-localhost ip6-loopback\n' > "$IMG/etc/hosts"

# --- 4. locale, keyboard, time --------------------------------------------------------------------
sed -i 's/^# *en_US.UTF-8 UTF-8/en_US.UTF-8 UTF-8/' "$IMG/etc/locale.gen"
run_logged image-locale in_img locale-gen
in_img update-locale LANG=en_US.UTF-8
printf 'XKBMODEL="pc105"\nXKBLAYOUT="us"\nXKBVARIANT=""\nXKBOPTIONS=""\nBACKSPACE="guess"\n' > "$IMG/etc/default/keyboard"
ln -sf /usr/share/zoneinfo/UTC "$IMG/etc/localtime"; echo UTC > "$IMG/etc/timezone"

# --- 5. live user ------------------------------------------------------------------------------------
# Live media convention: a passwordless user with admin rights. Its sudo/polkit rules are
# not in the image: riven-live-setup creates them at boot in the live session's RAM, so
# they can never reach an installed system. The installer removes the user itself.
if ! in_img id riven >/dev/null 2>&1; then
  in_img useradd -m -u 1000 -s /bin/bash -c "RIVEN Live" riven
fi
for g in sudo audio video render input netdev bluetooth plugdev users; do
  in_img getent group "$g" >/dev/null && in_img usermod -aG "$g" riven
done
in_img passwd -d riven >/dev/null
in_img runuser -u riven -- xdg-user-dirs-update 2>/dev/null || true
# Live session: "Install RIVEN" first in the dock.
mkdir -p "$IMG/home/riven/.config/riven"
cat > "$IMG/home/riven/.config/riven/shell.json" <<'JSON'
{
    "pinned": ["org.riven.installer.desktop", "org.kde.dolphin.desktop", "librewolf.desktop",
               "org.kde.konsole.desktop", "org.kde.kwrite.desktop", "org.riven.control.desktop"]
}
JSON
in_img chown -R riven:riven /home/riven/.config

# --- 6. services (riven-live-setup and the test probe are enabled by their packages) -------------
# (Compressed swap needs no service: systemd-zram-generator sets it up at every boot from
# /usr/lib/systemd/zram-generator.conf.d/60-riven.conf. zram-tools' zramswap is not installed.)
for u in sddm NetworkManager bluetooth power-profiles-daemon; do
  in_img systemctl enable "$u" >/dev/null 2>&1 || warn "could not enable $u"
done
in_img systemctl set-default graphical.target >/dev/null
# Privacy Charter: no connection the user did not ask for. fwupd's timer would fetch firmware
# metadata from the LVFS every day by itself; firmware updates stay available on request
# (`fwupdmgr refresh && fwupdmgr get-updates`, later the Software Center).
in_img systemctl disable fwupd-refresh.timer >/dev/null 2>&1 || true
# NetworkManager-wait-online stays on: what really needs the network at boot (network drives in
# /etc/fstab, ClamAV's updater) waits for it, while the login screen and the desktop never do
# (nothing on their path orders itself after network-online.target; boot-units-check.sh checks
# RIVEN's own units, vm-boot-timing.sh the booted system). ClamAV's two updater units are also
# ordered after multi-user.target (their 60-riven-background.conf drop-ins), so multi-user.target
# and graphical.target no longer wait for the network through them (performance-notes.md P2).
in_img systemctl enable NetworkManager-wait-online.service >/dev/null 2>&1 || warn "could not enable NetworkManager-wait-online"
in_img systemctl is-enabled riven-firewall.service >/dev/null 2>&1 || die "riven-firewall.service is not enabled"
# getty on tty1 would fight SDDM for the first VT on some setups.
in_img systemctl mask getty@tty1.service >/dev/null 2>&1 || true
# Fast boot: nothing starts at boot that only does work on request or cannot do any work here.
# snapperd answers snapper, the installer and Backup & recovery over D-Bus and is started by D-Bus
# the moment one of them calls (org.opensuse.Snapper.service); Debian's package also hooks it into
# sysinit.target, which started it at every boot for nothing.
in_img systemctl disable snapperd.service >/dev/null 2>&1 || true
# e2scrub checks ext4 file systems on LVM volumes; RIVEN installs Btrfs without LVM (lvm2 is not
# even installed), so these two could only ever find nothing.
in_img systemctl disable e2scrub_reap.service e2scrub_all.timer >/dev/null 2>&1 || true
# Baloo (Dolphin's file indexer) is off in /etc/xdg/baloofilerc, and Debian's user unit could never
# start in RIVEN anyway (its ExecCondition needs plasma-workspace's kde-systemd-start-condition): it
# only logged "Failed at step EXEC" at every sign-in. Indexing can still be started by hand
# (balooctl6 enable). (performance-notes.md P3)
in_img systemctl --global disable kde-baloo.service >/dev/null 2>&1 || true
# Mark the image's caches current, as systemd-update-done does after an update: without
# /etc/.updated and /var/.updated, systemd treats every boot of the live system (and the first boot
# of an installed one) as "after an update" and rebuilds the library cache (ldconfig), the journal
# message catalog and the system users before anything else can start. They are built here instead.
# (mksquashfs keeps whole seconds; equal seconds on both sides count as "up to date".)
in_img ldconfig
in_img journalctl --update-catalog
in_img systemd-sysusers >/dev/null
for d in etc var; do
  printf '# Written by RIVEN stage 55 (see systemd-update-done.service(8)).\nTIMESTAMP_NSEC=%s\n' \
    "$(date -r "$IMG/usr" +%s%N)" > "$IMG/$d/.updated"
  touch -r "$IMG/usr" "$IMG/$d/.updated"
done

# Wi-Fi country rules: RIVEN's kernel checks the rules file's signature against the upstream wireless-regdb
# keys built into the kernel (sforshee, wens). Debian's default copy is re-signed with Debian's own key, which
# only Debian's kernel knows, so the kernel rejected it ("regulatory.db is malformed or signature is missing")
# and fell back to the restrictive world rules (5 GHz passive only, no country). Use the upstream-signed copy.
in_img update-alternatives --set regulatory.db /lib/firmware/regulatory.db-upstream >/dev/null \
  || die "could not select the upstream-signed Wi-Fi rules file (regulatory.db-upstream)"
[[ "$(in_img readlink -f /lib/firmware/regulatory.db)" == */regulatory.db-upstream ]] \
  || die "regulatory.db does not point at the upstream-signed copy"

# One cursor for every app, X11 ones included (Debian's default would be the old X11 cursor).
# RIVEN ships Bibata Modern Ice: rounded and high-contrast at 32 px on a 1440p screen.
in_img update-alternatives --install /usr/share/icons/default/index.theme x-cursor-theme /usr/share/icons/Bibata-Modern-Ice/index.theme 100 >/dev/null 2>&1 \
  && in_img update-alternatives --set x-cursor-theme /usr/share/icons/Bibata-Modern-Ice/index.theme >/dev/null 2>&1 \
  || die "could not make the Bibata cursor the system default (bibata-cursor-theme is missing)"

# --- 7. caches -----------------------------------------------------------------------------------------
in_img fc-cache -f >/dev/null
in_img gtk-update-icon-cache -q -f /usr/share/icons/hicolor 2>/dev/null || true

# --- 8. initramfs (live-boot, Plymouth RIVEN theme, snapshot hook) ----------------------------------
in_img plymouth-set-default-theme riven
printf '[Daemon]\nTheme=riven\nShowDelay=0\nDeviceTimeout=8\n' > "$IMG/etc/plymouth/plymouthd.conf"
run_logged image-initramfs in_img update-initramfs -u -k "$krel"
[[ -f "$IMG/boot/initrd.img-$krel" ]] || die "initramfs for $krel was not generated"
# Inspect with the image's own tools (the host's unmkinitramfs may differ).
in_img lsinitramfs "/boot/initrd.img-$krel" > "$RIVEN_LOGS/image-initramfs-contents.log" 2>&1
grep -q 'plymouth/themes/riven/riven.script' "$RIVEN_LOGS/image-initramfs-contents.log" \
  || die "the RIVEN Plymouth theme is missing from the initramfs (see $RIVEN_LOGS/image-initramfs-contents.log)"
grep -q 'scripts/live' "$RIVEN_LOGS/image-initramfs-contents.log" || die "live-boot is missing from the initramfs"
grep -q 'scripts/local-bottom/riven-snapshot' "$RIVEN_LOGS/image-initramfs-contents.log" \
  || die "the riven-snapshot hook is missing from the initramfs"
ok "kernel $krel + initramfs (live-boot, Plymouth riven, snapshot hook)"

# --- 8b. lock screen check (D-031) -------------------------------------------------------------
# Run KWin's lock-screen greeter in its testing mode, without a display, with the environment
# the RIVEN session gives it. If it cannot load RIVEN's lock screen it falls back to KDE's,
# which cannot load without Plasma, and a locked session could never be unlocked.
greet_log="$RIVEN_LOGS/image-lockscreen-check.log"
chroot "$IMG" /usr/bin/env -i HOME=/tmp XDG_RUNTIME_DIR=/tmp LC_ALL=C.UTF-8 QT_QPA_PLATFORM=offscreen \
  PLASMA_DEFAULT_SHELL="$(sed -n 's/^export PLASMA_DEFAULT_SHELL=//p' "$IMG/usr/lib/riven/riven-session")" \
  timeout 15 /usr/lib/x86_64-linux-gnu/libexec/kscreenlocker_greet --testing > "$greet_log" 2>&1 || true
if grep -q -E 'outdated|Failed to load|went really wrong' "$greet_log" || ! grep -q 'Locked at' "$greet_log"; then
  cat "$greet_log" >&2
  die "the screen locker cannot load RIVEN's lock screen (see $greet_log)"
fi
ok "screen locker loads RIVEN's lock screen"

# --- 9. clean up --------------------------------------------------------------------------------------
in_img apt-get clean
rm -rf "$IMG"/var/lib/apt/lists/* "$IMG"/var/cache/apt/*.bin "$IMG"/tmp/* "$IMG"/var/tmp/* \
       "$IMG/usr/sbin/policy-rc.d" "$IMG/var/log/"*.log "$IMG/var/log/apt/"*
rm -f "$IMG/etc/resolv.conf"
if [[ -n "$resolv_link" ]]; then ln -s "$resolv_link" "$IMG/etc/resolv.conf"; else ln -s ../run/systemd/resolve/stub-resolv.conf "$IMG/etc/resolv.conf"; fi
: > "$IMG/etc/machine-id"
rm -f "$IMG/var/lib/dbus/machine-id"

in_img dpkg-query -W -f='${Package}\t${Version}\t${Architecture}\n' | sort > "$RIVEN_OUT/riven-desktop.packages"
img_umount
ok "image: $(wc -l < "$RIVEN_OUT/riven-desktop.packages") packages, $(du -sh "$IMG" | cut -f1)"
