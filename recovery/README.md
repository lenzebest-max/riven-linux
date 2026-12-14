# recovery/

**Status: exists** (D-021). Btrfs snapshots with snapper, `riven-recovery` (create, delete,
restore, undo), the "RIVEN snapshots" boot menu, snapshot boot with a RAM overlay, and the
Recovery Center page in the Control Center. Sources: `desktop/rootfs/usr/sbin/riven-recovery`,
`desktop/rootfs/etc/grub.d/42_riven_snapshots`,
`desktop/rootfs/etc/initramfs-tools/scripts/local-bottom/riven-snapshot`; package
`riven-recovery`. Tests: `tests/installer/qemu-install-test.sh` (rollback) and
`tests/installer/qemu-update-test.sh` (update rollback, undo, snapshot boot).

Not built yet: backups to external drives, scheduled backups, a separate recovery image.
