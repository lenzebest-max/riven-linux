"""Write the Leviathan brand files into the repo. gen_brand.py <repo> <mark.d.txt> <small.d.txt> <dir with riven-banner.txt, riven-logo.txt>"""
import io, os, re, sys

repo, mark_f, small_f, txt = sys.argv[1:5]
M = open(mark_f).read().strip()
S = open(small_f).read().strip()
B = os.path.join(repo, "assets", "branding")
L = os.path.join(repo, "riven-concepts", "brand", "logos")
VIOLET, LAV, TILE, EDGE = "#713BDE", "#A879FF", "#171722", "#2E2D40"


def w(path, s):
    io.open(path, "w", encoding="utf-8", newline="\n").write(s)


svg = lambda vb, body: f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{body}</svg>\n'
mark = lambda fill, d=M: f'<path d="{d}" fill="{fill}" fill-rule="evenodd"/>'
wm_inner = re.search(r"<g fill=\"#E8E5F0\">(.*)</g></svg>", open(os.path.join(B, "riven-wordmark.svg")).read(), re.S).group(1)

mark_svg = svg("0 0 96 96", mark(VIOLET))
small_svg = svg("0 0 16 16", f'<rect width="16" height="16" fill="{TILE}"/><rect width="16" height="1" fill="{EDGE}"/>'
                f'<g transform="translate(.5 .5) scale(.15625)">{mark(LAV, S)}</g>')
icon_svg = svg("0 0 96 96", f'<rect width="96" height="96" fill="{TILE}"/><rect width="96" height="1.5" fill="{EDGE}"/>'
               f'<g transform="translate(6 6) scale(.875)">{mark(LAV)}</g>')
grad = f'<defs><linearGradient id="rv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{LAV}"/><stop offset=".55" stop-color="{VIOLET}"/></linearGradient></defs>'
lock_h = lambda word: svg("0 0 174 40", f'<g transform="scale(0.42)">{mark(VIOLET)}</g><g transform="translate(54 8)" fill="{word}">{wm_inner}</g>')
lock_s = svg("0 0 120 112", f'<g transform="translate(24 0) scale(.75)">{mark(VIOLET)}</g><g transform="translate(0 88)" fill="#E8E5F0">{wm_inner}</g>')

w(os.path.join(B, "riven-mark.svg"), mark_svg)
w(os.path.join(B, "riven-mark-small.svg"), small_svg)
w(os.path.join(B, "riven-app-icon.svg"), icon_svg)
w(os.path.join(repo, "desktop", "riven-shell", "assets", "riven-mark.svg"), svg("0 0 96 96", mark("#fff")))
w(os.path.join(L, "riven-mark.svg"), mark_svg)
w(os.path.join(L, "riven-app-icon-16.svg"), small_svg)
w(os.path.join(L, "riven-app-icon.svg"), icon_svg)
w(os.path.join(L, "riven-mark-violet.svg"), svg("0 0 96 96", grad + mark("url(#rv)")))
w(os.path.join(L, "riven-mark-mono-white.svg"), svg("0 0 96 96", mark("#fff")))
w(os.path.join(L, "riven-mark-mono-black.svg"), svg("0 0 96 96", mark("#000")))
w(os.path.join(L, "riven-lockup-horizontal.svg"), lock_h("#E8E5F0"))
w(os.path.join(L, "riven-lockup-horizontal-light.svg"), lock_h("#09090F"))
w(os.path.join(L, "riven-lockup-stacked.svg"), lock_s)
banner = io.open(os.path.join(txt, "riven-banner.txt"), encoding="utf-8").read()
w(os.path.join(B, "ascii", "riven-banner.txt"), banner)
w(os.path.join(L, "riven-terminal-banner.txt"), banner)
w(os.path.join(repo, "desktop", "rootfs", "usr", "share", "riven", "terminal", "riven-logo.txt"),
  io.open(os.path.join(txt, "riven-logo.txt"), encoding="utf-8").read())
print("ok")
