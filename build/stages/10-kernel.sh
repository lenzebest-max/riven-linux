#!/usr/bin/env bash
# Stage 10 — build the RIVEN kernel from verified upstream source.
# Output: $RIVEN_OUT/vmlinuz, $RIVEN_OUT/kernel.config, $RIVEN_STAGING/modules/
source "$(dirname "${BASH_SOURCE[0]}")/../lib/common.sh"
ensure_dirs

fetch_verified "$KERNEL_URL" "$KERNEL_SHA256"
KSRC="$RIVEN_SRC/linux-$KERNEL_VERSION"
KBUILD="$RIVEN_STAGING/kernel-build"
FRAGMENT="$RIVEN_ROOT/kernel/config/riven-x86_64.fragment"
extract_once "$RIVEN_SOURCES/linux-$KERNEL_VERSION.tar.xz" "$KSRC"

mkdir -p "$KBUILD"
run_logged kernel-defconfig make -C "$KSRC" O="$KBUILD" ARCH=x86_64 x86_64_defconfig
# merge_config.sh word-splits its arguments, so it cannot take a path with
# spaces (the repo may live in one, e.g. "Riven linux"). Stage a copy.
install -m 0644 "$FRAGMENT" "$KBUILD/riven.fragment"
run_logged kernel-merge-config \
  "$KSRC/scripts/kconfig/merge_config.sh" -m -O "$KBUILD" "$KBUILD/.config" "$KBUILD/riven.fragment"
run_logged kernel-olddefconfig make -C "$KSRC" O="$KBUILD" ARCH=x86_64 olddefconfig

# Verify every requested symbol landed. Kconfig silently drops values whose
# dependencies are unmet; RIVEN treats that as a build error.
missing=0
while IFS= read -r line; do
  if [[ "$line" =~ ^(CONFIG_[A-Za-z0-9_]+)= ]]; then
    want="$line"
  elif [[ "$line" =~ ^#\ (CONFIG_[A-Za-z0-9_]+)\ is\ not\ set ]]; then
    want="$line"
  else
    continue
  fi
  sym="${BASH_REMATCH[1]}"
  have="$(grep -E "^(${sym}=|# ${sym} is not set)" "$KBUILD/.config" || true)"
  # An unset symbol may also be absent entirely when its menu is disabled.
  if [[ "$want" == "# $sym is not set" && -z "$have" ]]; then continue; fi
  if [[ "$have" != "$want" ]]; then
    warn "kconfig: wanted '$want', got '${have:-<absent>}'"
    missing=$((missing + 1))
  fi
done < "$FRAGMENT"
(( missing == 0 )) || die "$missing kernel config value(s) did not apply — fix kernel/config/riven-x86_64.fragment"
ok "kernel config verified against fragment"

run_logged kernel-build make -C "$KSRC" O="$KBUILD" ARCH=x86_64 -j"$RIVEN_JOBS" bzImage modules
rm -rf "$RIVEN_STAGING/modules"
run_logged kernel-modules-install make -C "$KSRC" O="$KBUILD" ARCH=x86_64 \
  INSTALL_MOD_PATH="$RIVEN_STAGING/modules" INSTALL_MOD_STRIP=1 modules_install

install -m 0644 "$KBUILD/arch/x86/boot/bzImage" "$RIVEN_OUT/vmlinuz"
install -m 0644 "$KBUILD/.config" "$RIVEN_OUT/kernel.config"
krel="$(make -s -C "$KSRC" O="$KBUILD" ARCH=x86_64 kernelrelease)"
echo "$krel" > "$RIVEN_OUT/kernel.release"
ok "kernel $krel -> $RIVEN_OUT/vmlinuz ($(du -h "$RIVEN_OUT/vmlinuz" | cut -f1))"
