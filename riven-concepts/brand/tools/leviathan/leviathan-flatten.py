"""Flatten the A2 Leviathan (body + head - eye, masks in the original) into ONE evenodd path at 96x96.
   flatten.py <parts.json> <out.d.txt> [margin]
"""
import json, sys
import pathops
from fontTools.svgLib.path import parse_path
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen

parts = json.load(open(sys.argv[1]))
margin = float(sys.argv[3]) if len(sys.argv) > 3 else 6.0


def to_path(d):
    p = pathops.Path()
    parse_path(d, p.getPen())
    # each part may self-overlap (tube bends): resolve to its nonzero outline first
    p.fillType = pathops.FillType.WINDING
    p.simplify()
    return p


body, head, eye = to_path(parts["body"]), to_path(parts["head"]), to_path(parts["eye"])
shape = pathops.op(body, head, pathops.PathOp.UNION)
shape = pathops.op(shape, eye, pathops.PathOp.DIFFERENCE)

bp = BoundsPen(None)
shape.draw(bp)
x0, y0, x1, y1 = bp.bounds
w, h = x1 - x0, y1 - y0
s = (96 - 2 * margin) / max(w, h)
dx = (96 - w * s) / 2 - x0 * s
dy = (96 - h * s) / 2 - y0 * s

out = pathops.Path()
shape.draw(TransformPen(out.getPen(), (s, 0, 0, s, dx, dy)))
out.simplify()  # canonical non-overlapping contours, so evenodd == nonzero


class Pen(SVGPathPen):
    def __init__(self):
        super().__init__(None, ntos=lambda v: ("%.2f" % v).rstrip("0").rstrip("."))


pen = Pen()
out.draw(pen)
d = pen.getCommands()
open(sys.argv[2], "w").write(d)
bp = BoundsPen(None); out.draw(bp)
print("contours", len(list(out.contours)), "bounds", [round(v, 2) for v in bp.bounds], "chars", len(d))
