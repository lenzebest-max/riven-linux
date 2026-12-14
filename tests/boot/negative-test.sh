#!/usr/bin/env bash
# Tests the test: boots an initramfs that is deliberately broken (os-release ID
# changed, so the 'os-release' self-test must fail) and requires the boot
# harness to report FAIL. A harness that cannot fail proves nothing.
source "$(dirname "${BASH_SOURCE[0]}")/../../build/lib/common.sh"
ensure_dirs

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir "$work/root"
( cd "$work/root" && zstd -dc "$RIVEN_OUT/initramfs-smoke.cpio.zst" | cpio -id --quiet )
sed -i 's/^ID=riven$/ID=not-riven/' "$work/root/etc/os-release"
( cd "$work/root" && find . -print0 | sort -z \
    | cpio --null --create --format=newc --owner=0:0 --quiet ) | zstd -q -o "$work/broken.cpio.zst"

if RIVEN_TEST_INITRD="$work/broken.cpio.zst" RIVEN_BOOT_TIMEOUT=120 RIVEN_TEST_LABEL=negative \
     bash "$RIVEN_ROOT/tests/boot/qemu-boot-test.sh" direct >"$work/out.log" 2>&1; then
  cat "$work/out.log"
  die "negative test: harness reported PASS for a broken image"
fi
grep -q 'mode=negative result=FAIL' "$work/out.log" \
  || { cat "$work/out.log"; die "negative test: harness did not classify the run as FAIL"; }
grep -q 'SELFTEST FAIL os-release' "$RIVEN_OUT/test-results/boot-direct.serial.log" \
  || die "negative test: failure was not the expected os-release self-test"
ok "negative test: harness correctly reported FAIL (os-release self-test)"
