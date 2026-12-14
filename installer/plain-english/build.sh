#!/bin/bash
# Compile RIVEN's plain-English installer wording (D-036) into the file Calamares loads
# before its own built-in English, and check it:
#   installer/plain-english/build.sh            (in the trixie SDK; needs Qt 6 lrelease/lconvert)
# Writes desktop/rootfs/usr/share/calamares/lang/calamares_en.qm (committed, shipped by
# riven-installer). When Calamares is installed (SDK test tools), every source text is
# also looked up in Calamares' own binaries: a text that is not there would never match.
set -euo pipefail
cd "$(dirname "$0")/../.."
TS=installer/plain-english/calamares_en.ts
QM=desktop/rootfs/usr/share/calamares/lang/calamares_en.qm
QTBIN=/usr/lib/qt6/bin
mkdir -p "$(dirname "$QM")"
"$QTBIN/lrelease" -silent -nounfinished "$TS" -qm "$QM"
python3 installer/plain-english/check.py "$TS" "$QM" "$QTBIN/lconvert"
