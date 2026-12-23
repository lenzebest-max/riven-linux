# Website: release facts and picture slots

## Switching the release

Edit **`website/release.json`** and nothing else. The page reads it on every visit. The ISO checker uses its size and SHA-256 too.

Then run `node tools/release/sync-website.mjs`. It copies the same facts into `index.html` for visitors without JavaScript and writes the `.sha256` file named in `sha256File`. `--check` only compares. `beta/release.json` stays the source for the other documents, and `node tools/release/check-release.mjs` compares the two.

| Field | Used for |
|---|---|
| `label`, `published` | Hero line, download section |
| `iso.name`, `iso.bytes`, `iso.sha256`, `iso.url` | Download button, facts, ISO checker |
| `sha256File`, `notesUrl` | Links in the download section |
| `contents` | "Contents" row |
| `tested` | "What has been tested" |
| `pageNote` | Highlighted note about how this build differs from the page. Set it to `""` for RC1 and it disappears. |
| `knownIssues` | Short list; the full list is `beta/KNOWN-ISSUES.md` |

## Picture slots

Replace a file under the same name. If the proportions change, update `width` and `height` on its `<img>` in `index.html`, and the `alt` text if the content changes. Never publish a capture with a host name such as `DESKTOP-…`, an "Unavailable" state or an all-black wallpaper.

| File | Pixels | Shows | Now |
|---|---|---|---|
| `img/desktop-moonwake.webp` | 1640 x 1000 | Desktop, left of the split | Cropped on the right to leave out an "Unavailable" network pill. A clean 1920 x 1170 or larger capture with the dock visible would be better. |
| `img/desktop-jade.webp` | 1640 x 1000 | The same desktop, other wallpaper | As above. Both must have the same size and layout. |
| `img/move.webp` | 1600 x 1053 | RIVEN Move | Control Center content, sidebar cropped |
| `img/search.webp` | 740 x 450 | Windows-key search | Best slot to replace: use 1480 x 900 |
| `img/games.webp` | 1600 x 1053 | Gaming Center | Empty library; one with games would be stronger |
| `img/privacy.webp` | 1600 x 1053 | Privacy Center | Score of 40; the full page also shows Tor, which is gone |
| `img/store.webp` | 1530 x 1480 | Store home | Cropped to the apps whose icons had loaded |
| `img/boot-menu.webp` | 1000 x 860 | Start menu with Windows | A design preview, and labelled so. Change the caption after replacing it with a real photo or capture. |
| `img/wall-tahoe-blue-hour.webp` | 1200 x 750 | Wallpaper | Credits are in the captions |
| `img/wall-faroe-coast.webp` | 1200 x 750 | Wallpaper | |
| `img/wall-glacier-lagoon.webp` | 1200 x 750 | Wallpaper | |
| `hero/poster.webp` | 1920 x 1080 | Hero without WebGL | Rendered from the 3D scene |
| `hero/poster-tall.webp` | 780 x 1200 | The same for phones | |
| `og.jpg` | 1200 x 630 | Link preview | |
| `Thumbnail.jpg` | 16:9 | Trailer poster | Goes with `trailer.mp4` |
| `trailer.mp4`, `RIVEN_Linux_Beta_Trailer.en.vtt` | 16:9 | Trailer and captions | Replace both together |

On wide screens the story pictures fill a frame from the top left and are cut on the right and at the bottom, so keep what matters in the top left. Convert with `cwebp -q 80 in.png -o out.webp`.

## 3D hero

`hero.js` draws `hero/leviathan.bin`, built from `riven-mark.svg` by `tools/website/build-leviathan.cjs`. `vendor/three.subset.min.js` is three.js r187 (MIT) bundled from `tools/website/three-subset.js`. It stops when off screen, shows one still frame with reduced motion, and leaves the poster in place without WebGL.

## Fonts and pictures

Space Grotesk and Inter are under the SIL Open Font License (`fonts/OFL-*.txt`). The three photographs are CC BY 2.0 / 4.0, credited on the page.
