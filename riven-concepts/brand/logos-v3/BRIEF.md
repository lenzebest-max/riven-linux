# RIVEN logo round 3 — brief

Owner (Len): "our logo needs to be like Kali, all the logos you generated were bullshit, it needs to be fierce
and classic Linux." The 20 marks in `../logos-v2/` and the current mark in `../logos/` are REJECTED — look at
them only to avoid repeating them (thin, abstract, "startup-y" letter-R marks are exactly what he dislikes).

## What "fierce and classic Linux" means here
- Reference spirit (do NOT copy any of them): Kali Linux's dragon (one sweeping single-colour creature
  silhouette, sharp, aggressive, iconic), Tux (a character), Arch's bold triangle, Debian's swirl, BlackArch,
  Parrot OS's parrot, FreeBSD's daemon. A distro mark people would put on a hoodie or a laptop sticker.
- A bold SILHOUETTE: one colour, strong shape, reads instantly at 16 px and looks great at 512 px.
  Fierce = sharp points, aggression, motion, teeth/claws/horns/blades allowed. Not cute, not corporate.
- RIVEN = "torn apart / split". Name meaning can inspire (a tear, a rift, a split), but the mark must be an
  emblem/creature first, not a typographic R.
- Colours: designs must work in pure white on #09090F and pure #09090F on white. Optional accent version in
  Royal Violet #713BDE / Lavender #A879FF.

## Deliverables (per agent, in this folder, prefix your files with your letter)
- 3 marks, each `<letter><n>-<name>.svg` (viewBox 0 0 512 512, single path group, fill="currentColor"
  so the gallery can recolour; no strokes-only hairlines; no text inside the mark).
- For your best one also `<letter><n>-<name>-lockup.svg`: mark + "RIVEN" wordmark (bold, wide-tracked,
  geometric or blackletter-free sans like Kali's; set as outlined paths or use font-family "Space Grotesk" 700).
- Draw with care: real curves (cubic Béziers), consistent stroke weight logic, deliberate negative space,
  symmetric where symmetric. Hand-tune coordinates; a sloppy blob is a fail.
- Check your work: render with headless Edge (up to 3 renders total), e.g. make a tiny HTML that shows each
  SVG at 512/128/32/16 px white-on-dark, then
  `& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --disable-gpu --window-size=1400,900 --screenshot=<scratch>\x.png "file:///<your html>"`
  and Read the PNG. Fix what looks weak.
- Report: file names, one line per mark (what it is, why it's fierce), screenshot path.
