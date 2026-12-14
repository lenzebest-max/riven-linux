#!/usr/bin/env bash
# Stage 40 — LFS chapter 5: multilib (m64 + m32) cross toolchain.
#
# Follows Multilib LFS 13.1 (https://www.linuxfromscratch.org/mlfs/view/13.1/),
# chapters 4.2 and 5, command for command. RIVEN deviations are marked
# "RIVEN:". Runs as an unprivileged user, as the book requires.
#
# Layout:  $LFS = $RIVEN_WORK/lfs/root   (future RIVEN root filesystem)
#          $LFS/tools                    (cross toolchain, removed after ch. 7)
# Steps are resumable: each writes $RIVEN_WORK/lfs/stamps/<step> on success.
source "$(dirname "${BASH_SOURCE[0]}")/../lib/common.sh"
ensure_dirs

[[ $EUID -ne 0 ]] || die "run the LFS toolchain stage as an unprivileged user, not root"

LFS="$RIVEN_WORK/lfs/root"
STAMPS="$RIVEN_WORK/lfs/stamps"
BUILDDIR="$RIVEN_WORK/lfs/build"
SRC="$RIVEN_SOURCES/lfs"
LFS_TGT=x86_64-lfs-linux-gnu
LFS_TGT32=i686-lfs-linux-gnu
mkdir -p "$STAMPS" "$BUILDDIR"

BINUTILS=binutils-2.47
GCC=gcc-16.2.0
GCC_VER=16.2.0
GLIBC=glibc-2.44
MPFR=mpfr-4.2.2
GMP=gmp-6.3.0
MPC=mpc-1.4.1

for f in $BINUTILS.tar.xz $GCC.tar.xz $GLIBC.tar.xz $MPFR.tar.xz $GMP.tar.xz $MPC.tar.xz \
         glibc-fhs-1.patch $GLIBC-upstream_fixes-1.patch; do
  [[ -f "$SRC/$f" ]] || die "missing $SRC/$f — run: riven-build lfs-fetch"
done
[[ -f "$RIVEN_SOURCES/linux-$KERNEL_VERSION.tar.xz" ]] || die "missing kernel source — run: riven-build kernel"

# step <name> <tarball|-> : runs the script on stdin inside the book's clean
# environment (env -i, LC_ALL=POSIX, PATH=$LFS/tools/bin:/usr/bin), in a fresh
# extraction of <tarball>. The source tree is deleted afterwards, as the book says.
step() {
  local name="$1" tarball="$2" dir="$BUILDDIR/$1"
  if [[ -f "$STAMPS/$name" ]]; then ok "$name (already built)"; return 0; fi
  rm -rf "$dir"; mkdir -p "$dir"
  [[ "$tarball" == - ]] || tar -xf "$tarball" -C "$dir" --strip-components=1
  local t0=$SECONDS
  run_logged "lfs-$name" env -i HOME="$HOME" TERM="${TERM:-dumb}" LFS="$LFS" LC_ALL=POSIX \
    LFS_TGT="$LFS_TGT" LFS_TGT32="$LFS_TGT32" PATH="$LFS/tools/bin:/usr/bin" \
    CONFIG_SITE="$LFS/usr/share/config.site" MAKEFLAGS="-j$RIVEN_JOBS" \
    SRC="$SRC" GCC_VER="$GCC_VER" RIVEN_SOURCES="$RIVEN_SOURCES" KERNEL_VERSION="$KERNEL_VERSION" \
    MPFR="$MPFR" GMP="$GMP" MPC="$MPC" GLIBC="$GLIBC" \
    bash --norc --noprofile -e -o pipefail -c "cd '$dir'; $(cat)"
  rm -rf "$dir"
  touch "$STAMPS/$name"
  ok "$name ($(( SECONDS - t0 ))s)"
}

# --- 4.2 Creating a limited directory layout (multilib: lib32) -------------------
step 00-layout - <<'EOS'
mkdir -pv $LFS/{lib64,etc,var} $LFS/usr/{bin,lib{,32},sbin}
for i in bin lib lib32 sbin; do
  ln -sv usr/$i $LFS/$i
done
mkdir -pv $LFS/tools
EOS

# --- 5.2 Binutils pass 1 ---------------------------------------------------------------------------
step 01-binutils-pass1 "$SRC/$BINUTILS.tar.xz" <<'EOS'
mkdir -v build
cd       build
../configure --prefix=$LFS/tools \
             --with-sysroot=$LFS \
             --target=$LFS_TGT   \
             --disable-nls       \
             --enable-gprofng=no \
             --disable-werror    \
             --enable-new-dtags  \
             --enable-default-hash-style=gnu
make
make install
EOS

# --- 5.3 GCC pass 1 (multilib m64,m32) -------------------------------------------------------------
step 02-gcc-pass1 "$SRC/$GCC.tar.xz" <<'EOS'
tar -xf $SRC/$MPFR.tar.xz
mv -v $MPFR mpfr
tar -xf $SRC/$GMP.tar.xz
mv -v $GMP gmp
tar -xf $SRC/$MPC.tar.xz
mv -v $MPC mpc
sed -e '/m64=/s/lib64/lib/' \
    -e '/m32=/s/m32=.*/m32=..\/lib32$(call if_multiarch,:i386-linux-gnu)/' \
    -i.orig gcc/config/i386/t-linux64
sed '/STACK_REALIGN_DEFAULT/s/0/(!TARGET_64BIT \&\& TARGET_SSE)/' \
      -i gcc/config/i386/i386.h
mkdir -v build
cd       build
../configure                     \
    --target=$LFS_TGT            \
    --prefix=$LFS/tools          \
    --with-glibc-version=2.44    \
    --with-sysroot=$LFS          \
    --with-newlib                \
    --without-headers            \
    --enable-default-pie         \
    --enable-default-ssp         \
    --disable-fixincludes        \
    --enable-initfini-array      \
    --disable-nls                \
    --disable-shared             \
    --enable-multilib            \
    --with-multilib-list=m64,m32 \
    --disable-decimal-float      \
    --disable-threads            \
    --disable-libatomic          \
    --disable-libgomp            \
    --disable-libquadmath        \
    --disable-libssp             \
    --disable-libvtv             \
    --disable-libstdcxx          \
    --enable-languages=c,c++
make
make install
cat ../gcc/{limitx,glimits,limity}.h  > \
  $($LFS_TGT-gcc -print-file-name=include)/limits.h
EOS

# --- 5.4 Linux API headers --------------------------------------------------------------------------
# RIVEN: headers come from RIVEN's own kernel (6.18 LTS), not the book's 7.1.8,
# so userspace headers match the kernel RIVEN ships (base-system/README.md).
step 03-linux-headers "$RIVEN_SOURCES/linux-$KERNEL_VERSION.tar.xz" <<'EOS'
make mrproper
make headers
find usr/include -type f ! -name '*.h' -delete
cp -rv usr/include $LFS/usr
EOS

# --- 5.5 Glibc: 64-bit, then 32-bit -------------------------------------------------------------------
step 04-glibc "$SRC/$GLIBC.tar.xz" <<'EOS'
ln -sfv ../lib/ld-linux-x86-64.so.2 $LFS/lib64
ln -sfv ../lib/ld-linux-x86-64.so.2 $LFS/lib64/ld-lsb-x86-64.so.3
patch -Np1 -i $SRC/glibc-fhs-1.patch
patch -Np1 -i $SRC/$GLIBC-upstream_fixes-1.patch
mkdir -v build
cd       build
echo "rootsbindir=/usr/sbin" > configparms
../configure                             \
      --prefix=/usr                      \
      --host=$LFS_TGT                    \
      --build=$(../scripts/config.guess) \
      --disable-nscd                     \
      libc_cv_slibdir=/usr/lib           \
      --enable-kernel=5.10
make
make DESTDIR=$LFS install
sed '/RTLDLIST=/s@/usr@@g' -i $LFS/usr/bin/ldd

# Book sanity check (64-bit) — RIVEN: asserted, not just displayed.
echo 'int main(){}' | $LFS_TGT-gcc -x c - -v -Wl,--verbose &> dummy.log
$LFS_TGT-readelf -l a.out | grep ': /lib' | tee /dev/stderr \
  | grep -q 'Requesting program interpreter: /lib64/ld-linux-x86-64.so.2'
grep -E -o "$LFS/lib.*/S?crt[1in].*succeeded" dummy.log | wc -l | grep -qx 3
grep -q "/lib.*/libc.so.6 " dummy.log
rm -v a.out dummy.log

make clean
find .. -name "*.a" -delete
CC="$LFS_TGT-gcc -m32"                   \
CXX="$LFS_TGT-g++ -m32"                  \
../configure                             \
      --prefix=/usr                      \
      --host=$LFS_TGT32                  \
      --build=$(../scripts/config.guess) \
      --disable-nscd                     \
      --with-headers=$LFS/usr/include    \
      --libdir=/usr/lib32                \
      --libexecdir=/usr/lib32            \
      libc_cv_slibdir=/usr/lib32         \
      --enable-kernel=5.10
make
make DESTDIR=$PWD/DESTDIR install
cp -a DESTDIR/usr/lib32 $LFS/usr/
install -vm644 DESTDIR/usr/include/gnu/{lib-names,stubs}-32.h \
               $LFS/usr/include/gnu/
ln -svf ../lib32/ld-linux.so.2 $LFS/lib/ld-linux.so.2

# Book sanity check (32-bit) — asserted.
echo 'int main(){}' > dummy.c
$LFS_TGT-gcc -m32 dummy.c
readelf -l a.out | grep '/ld-linux' | tee /dev/stderr \
  | grep -q 'Requesting program interpreter: /lib/ld-linux.so.2'
rm -v dummy.c a.out
EOS

# --- 5.6 Libstdc++ from GCC (multilib) ------------------------------------------------------------------
step 05-libstdcxx "$SRC/$GCC.tar.xz" <<'EOS'
mkdir -v build
cd       build
../libstdc++-v3/configure           \
    --host=$LFS_TGT                 \
    --build=$(../config.guess)      \
    CXX=$LFS_TGT-gcc           \
    --prefix=/usr                   \
    --enable-multilib               \
    --disable-nls                   \
    --disable-libstdcxx-pch         \
    --with-gxx-include-dir=/tools/$LFS_TGT/include/c++/$GCC_VER
make
make DESTDIR=$LFS install
rm -v $LFS/usr/lib/lib{stdc++{,exp,fs},supc++}.la
EOS

# --- RIVEN: toolchain acceptance test ---------------------------------------------------------------------
# C and C++ programs must link for both ABIs against the new sysroot, with the
# right ELF class and program interpreter. (They cannot run yet: chapter 7.)
step 06-toolchain-check - <<'EOS'
cat > t.c <<'EOF'
#include <stdio.h>
int main(void) { puts("riven"); return 0; }
EOF
cat > t.cc <<'EOF'
#include <iostream>
#include <string>
int main() { std::string s = "riven"; std::cout << s << '\n'; }
EOF
for abi in 64 32; do
  $LFS_TGT-gcc -m$abi t.c -o c$abi
  $LFS_TGT-g++ -m$abi t.cc -o cc$abi
done
$LFS_TGT-readelf -h c64  | grep -q 'Class:.*ELF64'
$LFS_TGT-readelf -h cc32 | grep -q 'Class:.*ELF32'
$LFS_TGT-readelf -l c64  | grep -q 'interpreter: /lib64/ld-linux-x86-64.so.2'
$LFS_TGT-readelf -l cc32 | grep -q 'interpreter: /lib/ld-linux.so.2'
$LFS_TGT-readelf -d cc32 | grep -q 'libstdc++.so'
echo "toolchain check: C and C++ link for m64 and m32"
EOS

ok "LFS chapter 5 multilib cross toolchain complete: $LFS/tools"
du -sh "$LFS/tools" "$LFS/usr" 2>/dev/null | sed 's/^/  /'
