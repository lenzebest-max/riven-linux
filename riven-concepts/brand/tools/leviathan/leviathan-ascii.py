"""Half-block ASCII of the Leviathan: ascii.py <d.txt> <cols> <rows> [thresh]
   Each cell = 1 px wide x 2 px tall (terminal cells are ~1:2, so pixels come out square)."""
import sys
import skia, pathops
from fontTools.svgLib.path import parse_path
from fontTools.pens.boundsPen import BoundsPen

d = open(sys.argv[1]).read()
cols, rows = int(sys.argv[2]), int(sys.argv[3])
th = float(sys.argv[4]) if len(sys.argv) > 4 else 0.45
bp = BoundsPen(None); parse_path(d, bp)
x0, y0, x1, y1 = bp.bounds
W, H, SS = cols, rows * 2, 8
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W*SS}" height="{H*SS}" viewBox="{x0} {y0} {x1-x0} {y1-y0}" '
       f'preserveAspectRatio="xMidYMid meet"><path d="{d}" fill="#fff" fill-rule="evenodd"/></svg>')
surf = skia.Surface(W * SS, H * SS)
c = surf.getCanvas(); c.clear(skia.ColorBLACK)
dom = skia.SVGDOM.MakeFromStream(skia.MemoryStream(svg.encode()))
dom.setContainerSize(skia.Size(W * SS, H * SS)); dom.render(c)
img = surf.makeImageSnapshot().toarray()
cov = lambda x, y: img[y*SS:(y+1)*SS, x*SS:(x+1)*SS, 0].mean() / 255.0
out = []
for r in range(rows):
    ln = ""
    for x in range(W):
        t, b = cov(x, 2*r) >= th, cov(x, 2*r+1) >= th
        ln += "█" if t and b else "▀" if t else "▄" if b else " "
    out.append(ln.rstrip())
while out and not out[-1]: out.pop()
while out and not out[0]: out.pop(0)
print("\n".join(out))
