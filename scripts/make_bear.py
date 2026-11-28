"""Genera la mascota (ós de peluix amb l'equipació de l'Escola Pia) en SVG estil cartoon."""
import math, random, sys

random.seed(7)

OUT = '#2B2233'        # contorn
FUR = '#EFE8DE'        # pelatge
FUR_SH = '#D9CCBC'     # ombra del pelatge
FUR_HI = '#FBF8F3'     # morro / clar
EAR_IN = '#E2CBB8'
NOSE = '#4B2E22'
NAVY = '#16214D'
NAVY_SH = '#0E1638'
LIME = '#8CD234'
LIME_SH = '#6FB322'
PAD = '#E9D3C2'


def tuft_path(cx, cy, rx, ry, n=28, amp=0.08, jitter=0.35, start=0.0, arc=2 * math.pi, closed=True, rot=0):
    """Contorn d'el·lipse amb floquets de pèl punxeguts (corbes)."""
    pts = []
    for i in range(n + (0 if closed else 1)):
        a = start + arc * i / n
        pts.append(a)
    def P(a, s):
        x = math.cos(a) * rx * s
        y = math.sin(a) * ry * s
        cr, sr = math.cos(rot), math.sin(rot)
        return (cx + x * cr - y * sr, cy + x * sr + y * cr)
    d = []
    b0 = P(pts[0], 1 - amp * 0.4)
    d.append(f"M{b0[0]:.1f},{b0[1]:.1f}")
    segs = len(pts) if closed else len(pts) - 1
    for i in range(segs):
        a0 = pts[i]
        a1 = pts[(i + 1) % len(pts)] if closed else pts[i + 1]
        if closed and i == segs - 1:
            a1 = pts[0] + 2 * math.pi
        da = a1 - a0
        k = 1 + amp * (0.35 + random.random() * (0.6 + jitter * 1.6))
        tip_a = a0 + da * (0.55 + (random.random() - 0.5) * 0.25)
        tip = P(tip_a, k)
        c1 = P(a0 + da * 0.25, 1 + amp * 0.7)
        b1 = P(a1, 1 - amp * 0.4)
        c2 = P(a0 + da * 0.85, 1 + amp * 0.15)
        d.append(f"Q{c1[0]:.1f},{c1[1]:.1f} {tip[0]:.1f},{tip[1]:.1f}")
        d.append(f"Q{c2[0]:.1f},{c2[1]:.1f} {b1[0]:.1f},{b1[1]:.1f}")
    if closed:
        d.append('Z')
    return ' '.join(d)


def fur_strokes(cx, cy, rx, ry, count, length=14, color=FUR_SH, width=3.2, avoid=None):
    out = []
    for _ in range(count):
        for _try in range(30):
            a = random.random() * 2 * math.pi
            r = 0.5 + random.random() * 0.38
            x, y = cx + math.cos(a) * rx * r, cy + math.sin(a) * ry * r
            if avoid and any((x - ax) ** 2 / arx ** 2 + (y - ay) ** 2 / ary ** 2 < 1 for ax, ay, arx, ary in avoid):
                continue
            break
        ang = math.atan2(y - cy, x - cx) + (random.random() - 0.5) * 0.9
        L = length * (0.7 + random.random() * 0.6)
        x2, y2 = x + math.cos(ang) * L, y + math.sin(ang) * L
        mx, my = (x + x2) / 2 + math.cos(ang + 1.57) * L * 0.25, (y + y2) / 2 + math.sin(ang + 1.57) * L * 0.25
        out.append(f'<path d="M{x:.1f},{y:.1f} Q{mx:.1f},{my:.1f} {x2:.1f},{y2:.1f}" stroke="{color}" stroke-width="{width}" fill="none" stroke-linecap="round"/>')
    return '\n'.join(out)


def bear_svg(expression='happy', show_bg=False):
    s = []
    W, H = 600, 700
    s.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">')
    s.append('<title>Mascota Balmes</title>')
    s.append('<defs><radialGradient id="fur" cx="45%%" cy="38%%" r="70%%"><stop offset="0" stop-color="#FBF7F1"/><stop offset=".65" stop-color="%s"/><stop offset="1" stop-color="#DCCFBF"/></radialGradient></defs>' % FUR)
    if show_bg:
        s.append(f'<rect width="{W}" height="{H}" fill="#F3F6EC"/>')
    sw = 'stroke="%s" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"' % OUT

    # ombra al terra
    s.append('<ellipse cx="300" cy="668" rx="230" ry="22" fill="#000" opacity=".12"/>')

    # ---- COS (samarreta) ----
    torso = "M195,372 C170,420 168,500 188,548 L412,548 C432,500 430,420 405,372 C370,350 230,350 195,372 Z"
    s.append(f'<path d="{torso}" fill="{NAVY}" {sw}/>')
    # pit verd (part de dalt de la samarreta) amb vora corba
    s.append('<clipPath id="torsoClip"><path d="%s"/></clipPath>' % torso)
    s.append(f'<path clip-path="url(#torsoClip)" d="M150,340 L450,340 L450,430 C400,452 360,432 300,446 C240,460 200,438 150,452 Z" fill="{LIME}"/>')
    s.append(f'<path clip-path="url(#torsoClip)" d="M150,452 C200,438 240,460 300,446 C360,432 400,452 450,430" fill="none" stroke="{LIME_SH}" stroke-width="5"/>')
    # taques "camuflatge" suaus del disseny de la samarreta
    s.append(f'<g clip-path="url(#torsoClip)" fill="{LIME_SH}" opacity=".45"><ellipse cx="240" cy="405" rx="28" ry="12"/><ellipse cx="330" cy="398" rx="22" ry="10"/><ellipse cx="380" cy="420" rx="16" ry="8"/></g>')
    s.append(f'<path d="{torso}" fill="none" {sw}/>')
    # petit logotip genèric (figura amb braços enlaire) en blanc
    s.append('<g transform="translate(362,420) scale(1.1)" fill="#fff" opacity=".95"><circle cx="8" cy="-10" r="4.5"/><path d="M-6,-14 C-2,-2 2,6 4,16 L8,16 C8,6 10,-2 20,-12 C12,-6 8,-2 6,0 C4,-4 0,-9 -6,-14 Z"/></g>')

    # ---- PANTALONS ----
    shorts = "M186,530 C178,560 176,590 182,612 L292,616 L300,590 L308,616 L418,612 C424,590 422,560 414,530 Z"
    s.append(f'<path d="{shorts}" fill="{NAVY}" {sw}/>')
    s.append('<clipPath id="shortsClip"><path d="%s"/></clipPath>' % shorts)
    s.append(f'<g clip-path="url(#shortsClip)" fill="{LIME}"><path d="M178,540 L200,540 L196,620 L174,620 Z"/><path d="M400,540 L422,540 L426,620 L404,620 Z"/></g>')
    s.append(f'<path d="{shorts}" fill="none" {sw}/>')
    s.append(f'<path d="M190,546 C260,556 340,556 410,546" fill="none" stroke="{NAVY_SH}" stroke-width="5" stroke-linecap="round"/>')
    s.append(f'<path d="M300,560 L300,592" fill="none" stroke="{NAVY_SH}" stroke-width="4" stroke-linecap="round"/>')

    # ---- PEUS (asseguts, plantes cap endavant) ----
    for fx, rot in ((215, -0.22), (385, 0.22)):
        s.append(f'<path d="{tuft_path(fx, 630, 66, 54, n=20, amp=.09, rot=rot)}" fill="url(#fur)" {sw}/>')
        s.append(f'<ellipse cx="{fx}" cy="638" rx="36" ry="30" fill="{PAD}" transform="rotate({math.degrees(rot):.0f} {fx} 638)"/>')
        for dx in (-21, 0, 21):
            s.append(f'<circle cx="{fx + dx * math.cos(rot):.1f}" cy="{610 + dx * math.sin(rot) + abs(dx)*0.15:.1f}" r="7.5" fill="{PAD}"/>')

    # ---- BRAÇOS (mànigues + mans) ----
    for side in (-1, 1):
        sx = 300 + side * 120
        sleeve = f"M{sx - side*10},{372} C{sx + side*55},{370} {sx + side*75},{420} {sx + side*62},{455} C{sx + side*35},{462} {sx + side*5},{450} {sx - side*12},{432} Z"
        s.append(f'<path d="{sleeve}" fill="{NAVY}" {sw}/>')
        s.append(f'<path d="{tuft_path(sx + side*50, 478, 38, 42, n=16, amp=.1)}" fill="url(#fur)" {sw}/>')
        s.append(f'<path d="M{sx + side*38},{486} q{side*10},8 {side*22},2" fill="none" stroke="{FUR_SH}" stroke-width="4" stroke-linecap="round"/>')

    # ---- ORELLES ----
    for ex, ey in ((172, 118), (428, 118)):
        s.append(f'<path d="{tuft_path(ex, ey, 60, 58, n=18, amp=.11)}" fill="url(#fur)" {sw}/>')
        s.append(f'<ellipse cx="{ex + (12 if ex < 300 else -12)}" cy="{ey + 8}" rx="30" ry="30" fill="{EAR_IN}"/>')

    # ---- CAP ----
    # ombra del cap sobre la samarreta
    s.append('<ellipse cx="300" cy="378" rx="120" ry="22" fill="#000" opacity=".18"/>')
    head = tuft_path(300, 238, 172, 150, n=34, amp=.085)
    s.append(f'<path d="{head}" fill="url(#fur)" {sw}/>')
    s.append(fur_strokes(300, 222, 145, 120, 11, length=12, width=3, avoid=[(300, 292, 100, 80), (238, 226, 40, 40), (362, 226, 40, 40)]))

    # morro
    s.append(f'<path d="{tuft_path(300, 300, 86, 64, n=26, amp=.06)}" fill="{FUR_HI}" stroke="{FUR_SH}" stroke-width="3"/>')

    # galtes
    s.append('<ellipse cx="200" cy="292" rx="26" ry="15" fill="#F2A7A0" opacity=".45"/>')
    s.append('<ellipse cx="400" cy="292" rx="26" ry="15" fill="#F2A7A0" opacity=".45"/>')

    # ulls
    for ex in (238, 362):
        if expression == 'wink' and ex == 362:
            s.append(f'<path d="M{ex-18},226 Q{ex},210 {ex+18},226" fill="none" stroke="{OUT}" stroke-width="7" stroke-linecap="round"/>')
            continue
        s.append(f'<ellipse cx="{ex}" cy="226" rx="17" ry="20" fill="#2A1A14"/>')
        s.append(f'<circle cx="{ex + 5}" cy="219" r="6" fill="#fff"/>')
        s.append(f'<circle cx="{ex - 6}" cy="234" r="2.8" fill="#fff" opacity=".85"/>')
    # celles de pèl
    s.append(f'<path d="M214,192 Q236,180 258,190" fill="none" stroke="{FUR_SH}" stroke-width="6" stroke-linecap="round"/>')
    s.append(f'<path d="M342,190 Q364,180 386,192" fill="none" stroke="{FUR_SH}" stroke-width="6" stroke-linecap="round"/>')

    # nas
    s.append(f'<path d="M268,268 C268,250 332,250 332,268 C332,288 312,300 300,300 C288,300 268,288 268,268 Z" fill="{NOSE}" stroke="{OUT}" stroke-width="5"/>')
    s.append('<ellipse cx="288" cy="263" rx="11" ry="6" fill="#fff" opacity=".55"/>')
    # boca
    if expression in ('happy', 'wink'):
        s.append(f'<path d="M300,300 L300,316" stroke="{OUT}" stroke-width="5" stroke-linecap="round"/>')
        s.append(f'<path d="M268,318 Q284,340 300,318 Q316,340 332,318" fill="none" stroke="{OUT}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>')
    elif expression == 'cheer':
        s.append(f'<path d="M300,300 L300,312" stroke="{OUT}" stroke-width="5" stroke-linecap="round"/>')
        s.append(f'<path d="M270,316 Q300,312 330,316 Q326,356 300,358 Q274,356 270,316 Z" fill="#7A2E2E" stroke="{OUT}" stroke-width="5" stroke-linejoin="round"/>')
        s.append('<path d="M282,344 Q300,334 318,344 Q312,354 300,354 Q288,354 282,344 Z" fill="#E77B7B"/>')

    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    expr = sys.argv[1] if len(sys.argv) > 1 else 'happy'
    out = sys.argv[2] if len(sys.argv) > 2 else f'mascota-{expr}.svg'
    open(out, 'w').write(bear_svg(expr))
    print(out)
