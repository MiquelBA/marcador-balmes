"""Full de referència (turnaround) de la mascota dempeus: davant, costat i esquena.
Pensat per a programes de 3D (mateixa alçada i proporcions a les tres vistes)."""
import math, random, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import make_bear as B
import make_rig as R

tuft = B.tuft_path
OUT, FUR_SH = B.OUT, B.FUR_SH
SW = R.SW
FUR = 'url(#mfur)'
W, H = 600, 780
GROUND = 748


def svg_open():
    return [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">', R.DEFS,
            f'<ellipse cx="300" cy="{GROUND}" rx="170" ry="16" fill="#000" opacity=".16"/>']


def legs_front(back=False):
    s = []
    for lx in (248, 352):
        s.append(f'<path d="{tuft(lx, 652, 50, 64, n=18, amp=.07)}" fill="{FUR}" {SW}/>')
    for fx in (242, 358):
        s.append(f'<path d="{tuft(fx, 716, 58, 30, n=18, amp=.08)}" fill="{FUR}" {SW}/>')
        if back:
            s.append(f'<ellipse cx="{fx}" cy="724" rx="34" ry="14" fill="url(#mpad)"/>')
    s.append('<ellipse cx="300" cy="604" rx="96" ry="14" fill="url(#mao)"/>')
    return '\n'.join(s)


def arms(side_list=(-1, 1)):
    s = []
    for side in side_list:
        sx = 300 + side * 120
        sleeve = (f"M{sx - side*10},372 C{sx + side*55},370 {sx + side*75},420 {sx + side*62},455 "
                  f"C{sx + side*35},462 {sx + side*5},450 {sx - side*12},432 Z")
        s.append(f'<path d="{tuft(sx + side*50, 478, 38, 42, n=16, amp=.1)}" fill="{FUR}" {SW}/>')
        s.append(f'<path d="{sleeve}" fill="url(#mnavy)" {SW}/>')
    return '\n'.join(s)


def torso_front():
    torso = "M195,372 C170,420 168,500 188,548 L412,548 C432,500 430,420 405,372 C370,350 230,350 195,372 Z"
    s = [f'<clipPath id="tf"><path d="{torso}"/></clipPath>', f'<path d="{torso}" fill="url(#mnavy)" {SW}/>',
         '<path clip-path="url(#tf)" d="M150,340 L450,340 L450,430 C400,452 360,432 300,446 C240,460 200,438 150,452 Z" fill="url(#mlime)"/>',
         f'<path clip-path="url(#tf)" d="M150,452 C200,438 240,460 300,446 C360,432 400,452 450,430" fill="none" stroke="{B.LIME_SH}" stroke-width="5"/>',
         '<path clip-path="url(#tf)" d="M150,340 L230,340 C205,420 205,500 222,560 L150,560 Z" fill="#000" opacity=".16"/>',
         '<path clip-path="url(#tf)" d="M450,340 L380,340 C402,420 402,500 386,560 L450,560 Z" fill="#000" opacity=".2"/>',
         '<ellipse clip-path="url(#tf)" cx="300" cy="372" rx="160" ry="44" fill="url(#mao)"/>',
         f'<path d="{torso}" fill="none" {SW}/>',
         '<g transform="translate(362,420) scale(1.1)" fill="#fff" opacity=".95"><circle cx="8" cy="-10" r="4.5"/><path d="M-6,-14 C-2,-2 2,6 4,16 L8,16 C8,6 10,-2 20,-12 C12,-6 8,-2 6,0 C4,-4 0,-9 -6,-14 Z"/></g>']
    return '\n'.join(s)


def shorts(back=False):
    sh = "M186,530 C178,560 176,590 182,612 L292,616 L300,598 L308,616 L418,612 C424,590 422,560 414,530 Z"
    s = [f'<clipPath id="ts{int(back)}"><path d="{sh}"/></clipPath>', f'<path d="{sh}" fill="url(#mnavy)" {SW}/>',
         f'<g clip-path="url(#ts{int(back)})" fill="url(#mlime)"><path d="M178,540 L200,540 L196,620 L174,620 Z"/><path d="M400,540 L422,540 L426,620 L404,620 Z"/></g>',
         f'<ellipse clip-path="url(#ts{int(back)})" cx="300" cy="532" rx="130" ry="18" fill="url(#mao)"/>',
         f'<path d="{sh}" fill="none" {SW}/>']
    if back:
        s.append(f'<path d="{tuft(300, 566, 24, 22, n=12, amp=.16)}" fill="{FUR}" stroke="{OUT}" stroke-width="5"/>')
    return '\n'.join(s)


def front():
    random.seed(7)
    s = svg_open()
    s.append(legs_front())
    s.append(shorts())
    s.append(torso_front())
    s.append(arms())
    # cap: reutilitza el del rig (amb expressió contenta)
    rig = R.rig()
    head = rig[rig.index('<g class="b-head"'):rig.rindex('</g>\n</g>')]
    s.append('<style>.b-eye-happy,.b-mouth-open,.b-mouth-o,.b-xmas,.b-hands{display:none}</style>')
    s.append(head + '</g>')
    s.append('</svg>')
    return '\n'.join(s)


def back():
    random.seed(11)
    s = svg_open()
    s.append(legs_front(back=True))
    s.append(shorts(back=True))
    torso = "M195,372 C170,420 168,500 188,548 L412,548 C432,500 430,420 405,372 C370,350 230,350 195,372 Z"
    s += [f'<clipPath id="tb"><path d="{torso}"/></clipPath>', f'<path d="{torso}" fill="url(#mnavy)" {SW}/>',
          '<path clip-path="url(#tb)" d="M150,340 L262,340 C236,360 214,392 200,430 L150,440 Z" fill="url(#mlime)"/>',
          '<path clip-path="url(#tb)" d="M450,340 L338,340 C364,360 386,392 400,430 L450,440 Z" fill="url(#mlime)"/>',
          '<path clip-path="url(#tb)" d="M150,340 L230,340 C205,420 205,500 222,560 L150,560 Z" fill="#000" opacity=".18"/>',
          '<path clip-path="url(#tb)" d="M450,340 L380,340 C402,420 402,500 386,560 L450,560 Z" fill="#000" opacity=".18"/>',
          '<ellipse clip-path="url(#tb)" cx="300" cy="372" rx="160" ry="40" fill="url(#mao)"/>',
          f'<path d="{torso}" fill="none" {SW}/>',
          # brodat a l'esquena (com a l'equipació real)
          '<text x="286" y="478" text-anchor="end" font-family="Montserrat, Arial, sans-serif" font-weight="700" font-size="26" fill="#fff">Escola</text>',
          '<text x="316" y="478" text-anchor="start" font-family="Montserrat, Arial, sans-serif" font-weight="700" font-size="26" fill="#fff">Pia</text>',
          f'<g transform="translate(293,458) scale(1.2)" fill="{B.LIME}"><circle cx="8" cy="-10" r="4.5"/><path d="M-6,-14 C-2,-2 2,6 4,16 L8,16 C8,6 10,-2 20,-12 C12,-6 8,-2 6,0 C4,-4 0,-9 -6,-14 Z"/></g>']
    s.append(arms())
    for ex, ey in ((172, 118), (428, 118)):
        s.append(f'<path d="{tuft(ex, ey, 60, 58, n=18, amp=.11)}" fill="{FUR}" {SW}/>')
        s.append(f'<ellipse cx="{ex}" cy="{ey + 6}" rx="34" ry="32" fill="#000" opacity=".06"/>')
    hp = tuft(300, 238, 172, 150, n=34, amp=.085)
    s += [f'<clipPath id="hb"><path d="{hp}"/></clipPath>', f'<path d="{hp}" fill="{FUR}" {SW}/>',
          '<ellipse clip-path="url(#hb)" cx="300" cy="392" rx="210" ry="96" fill="url(#mao)" opacity=".7"/>',
          '<path clip-path="url(#hb)" d="M450,210 C440,140 380,100 310,94" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" opacity=".5"/>',
          B.fur_strokes(300, 230, 150, 130, 22, length=13, width=3)]
    s.append('</svg>')
    return '\n'.join(s)


def side():
    random.seed(5)
    s = svg_open()
    # cama i peu del fons (més foscos)
    s.append(f'<path d="{tuft(272, 652, 48, 62, n=16, amp=.07)}" fill="#D8CCBC" {SW}/>')
    s.append(f'<path d="{tuft(292, 716, 60, 28, n=16, amp=.08)}" fill="#D8CCBC" {SW}/>')
    # cua
    s.append(f'<path d="{tuft(214, 566, 24, 22, n=12, amp=.16)}" fill="{FUR}" stroke="{OUT}" stroke-width="5"/>')
    # pantaló de perfil
    sh = "M222,530 C212,562 212,596 222,614 L384,614 C394,596 394,562 384,530 Z"
    s += [f'<clipPath id="ss"><path d="{sh}"/></clipPath>', f'<path d="{sh}" fill="url(#mnavy)" {SW}/>',
          '<path clip-path="url(#ss)" d="M286,520 L314,520 L318,630 L282,630 Z" fill="url(#mlime)"/>', f'<path d="{sh}" fill="none" {SW}/>']
    # cama i peu del davant
    s.append(f'<path d="{tuft(304, 652, 52, 64, n=18, amp=.07)}" fill="{FUR}" {SW}/>')
    s.append(f'<path d="{tuft(330, 716, 68, 30, n=20, amp=.08)}" fill="{FUR}" {SW}/>')
    s.append('<ellipse cx="300" cy="606" rx="80" ry="12" fill="url(#mao)"/>')
    # tors de perfil (panxa cap a la dreta)
    torso = "M236,372 C206,420 204,500 222,548 L384,548 C404,500 404,430 372,374 C334,354 272,354 236,372 Z"
    s += [f'<clipPath id="st"><path d="{torso}"/></clipPath>', f'<path d="{torso}" fill="url(#mnavy)" {SW}/>',
          '<path clip-path="url(#st)" d="M290,340 L420,340 L420,452 C390,452 360,440 330,446 C310,420 300,380 290,340 Z" fill="url(#mlime)"/>',
          '<path clip-path="url(#st)" d="M190,340 L260,340 C240,420 238,500 250,560 L190,560 Z" fill="#000" opacity=".2"/>',
          '<ellipse clip-path="url(#st)" cx="330" cy="372" rx="110" ry="36" fill="url(#mao)"/>',
          f'<path d="{torso}" fill="none" {SW}/>']
    # braç (davant del cos)
    s.append(f'<path d="{tuft(318, 484, 38, 42, n=16, amp=.1)}" fill="{FUR}" {SW}/>')
    s.append(f'<path d="M268,380 C300,366 338,376 346,404 C350,428 344,450 330,462 C306,468 284,462 274,448 C262,428 258,400 268,380 Z" fill="url(#mnavy)" {SW}/>')
    # cap de perfil
    s.append(f'<path d="{tuft(232, 112, 44, 56, n=16, amp=.11, rot=-.25)}" fill="{FUR}" {SW}/>')
    s.append('<ellipse cx="240" cy="118" rx="18" ry="30" fill="url(#mear)" transform="rotate(-14 240 118)"/>')
    hp = tuft(290, 236, 152, 148, n=32, amp=.085)
    s += [f'<clipPath id="sh"><path d="{hp}"/></clipPath>', f'<path d="{hp}" fill="{FUR}" {SW}/>',
          '<ellipse clip-path="url(#sh)" cx="290" cy="390" rx="190" ry="90" fill="url(#mao)" opacity=".7"/>',
          '<path clip-path="url(#sh)" d="M160,200 C170,140 220,100 286,92" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" opacity=".5"/>',
          B.fur_strokes(260, 225, 120, 120, 12, length=12, width=3, avoid=[(380, 220, 40, 40), (420, 285, 80, 60)])]
    # morro que sobresurt
    s.append(f'<path d="{tuft(418, 284, 66, 50, n=22, amp=.06)}" fill="url(#mmuzzle)" stroke="{FUR_SH}" stroke-width="3"/>')
    s.append(f'<path d="M454,250 C470,244 490,252 490,266 C490,282 474,290 460,286 C448,282 444,256 454,250 Z" fill="url(#mnose)" stroke="{OUT}" stroke-width="5"/>')
    s.append('<ellipse cx="466" cy="258" rx="8" ry="4.5" fill="#fff" opacity=".7"/>')
    s.append(f'<path d="M462,292 C456,306 444,312 428,308" fill="none" stroke="{OUT}" stroke-width="5" stroke-linecap="round"/>')
    s.append('<ellipse cx="352" cy="292" rx="22" ry="13" fill="#F2A7A0" opacity=".45"/>')
    s.append('<ellipse cx="376" cy="222" rx="13" ry="19" fill="url(#meye)"/><circle cx="380" cy="215" r="5" fill="#fff"/>')
    s.append(f'<path d="M356,190 Q374,180 392,190" fill="none" stroke="{FUR_SH}" stroke-width="6" stroke-linecap="round"/>')
    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    os.makedirs(out, exist_ok=True)
    for name, fn in (('davant', front), ('costat', side), ('esquena', back)):
        open(f'{out}/turnaround-{name}.svg', 'w').write(fn())
        print(name)
