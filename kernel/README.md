# kernel/

RIVEN kernel configuration. The kernel is built by `build/stages/10-kernel.sh`.

- **Base:** upstream `x86_64_defconfig` for the pinned version (`build/config/versions.env`).
- **RIVEN fragment:** `config/riven-x86_64.fragment`, merged with `merge_config.sh`, then
  `olddefconfig`. Every line in the fragment is checked against the final `.config`, and the
  build fails if Kconfig dropped a value (unmet dependency, renamed symbol). The fragment is
  the exact, auditable record of RIVEN's deviations from upstream defaults.

## Why the fragment enables what it does

| Group | Reason |
|---|---|
| Boot (EFI stub, zstd, devtmpfs) | UEFI and BIOS boot from GRUB; compact compressed kernel and initramfs |
| Responsiveness (`PREEMPT` dynamic, 1000 Hz, autogroup) | desktop latency; `PREEMPT_DYNAMIC` lets the boot command line pick a lighter model for servers or battery |
| `NTSYNC` | in-kernel NT sync primitives used by Wine/Proton for correct and fast Windows game synchronisation |
| DRM: simpledrm, virtio-gpu, bochs built in; amdgpu, i915 as modules | early graphical console on any firmware framebuffer and in VMs; real GPU drivers load from the root filesystem with their firmware |
| virtio family | first-class QEMU/KVM testing and VM installs |
| ext4, Btrfs, exFAT, NTFS3, squashfs, overlayfs, ISO9660, FUSE | default and optional root filesystems, live media, USB drives, read-only Windows access for migration |
| dm-crypt | LUKS2 full-disk encryption |
| cgroups, BPF, seccomp, namespaces, PSI | systemd's documented requirements; Flatpak, Steam pressure-vessel and browser sandboxes |
| Landlock, Yama, AppArmor, Lockdown, BPF LSM + hardening options | see SECURITY_MODEL.md §4 |
| nftables, WireGuard | firewall backend; built-in VPN |

## Later

- Module signing with an RIVEN key (Secure Boot path, D-006).
- An RIVEN boot logo (replacing upstream's logo hook) only if the userspace splash cannot
  cover early boot.
- `linux-riven-latest` tracking the stable series for very new hardware.
