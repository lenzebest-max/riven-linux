# packages/

RIVEN ships as Debian packages from its own signed repository (D-029).

| Path | What |
|---|---|
| `riven-desktop.list` | the Debian 13 packages the image is built from (stage 50/55) |
| `riven/debian/` | packaging of RIVEN's own source package `riven` (built by `riven-build packages`, stage 45): `riven-shell`, `riven-control`, `riven-session`, `riven-theme`, `riven-base`, `riven-recovery`, `riven-report`, `riven-archive-keyring`, `riven-installer`, `riven-live`, `riven-tests`, `riven-desktop` |
| `keys/` | the repository's public signing key and its fingerprint (the private key stays in `~/riven-work/keys` on the build machine) |

The kernel packages (`linux-image/-headers-6.18.59-riven<ABI>`, `linux-image-riven`,
`linux-headers-riven`) are built by stage 15. `riven-build repo` (stage 48) publishes
everything to `~/riven-work/repo`.

Versions: `RIVEN_VERSION` 0.3.0-rc1 becomes package version `0.3.0~rc1`. A published version
is never rebuilt with different content; bump the version instead.
