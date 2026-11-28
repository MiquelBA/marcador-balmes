"""Mascota articulada: el mateix ós, però amb les parts separades en grups (<g>) perquè
es puguin animar amb CSS (cap, braços, peus, cos) i amb totes les expressions incloses.
Genera assets/mascota.svg per al marcador."""
import math, random, sys
sys.path.insert(0, __import__('os').path.dirname(__file__))
import make_bear as B

random.seed(7)
OUT, FUR_SH, FUR_HI, EAR_IN, NOSE = B.OUT, B.FUR_SH, B.FUR_HI, B.EAR_IN, B.NOSE
NAVY, NAVY_SH, LIME, LIME_SH, PAD = B.NAVY, B.NAVY_SH, B.LIME, B.LIME_SH, B.PAD
tuft = B.tuft_path
SW = f'stroke="{OUT}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"'
RED, RED_SH, WHITE = '#D62C3A', '#A81E2B', '#FFFFFF'


DEFS = (
    '<defs>'
    '<radialGradient id="mfur" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#FFFDF9"/><stop offset=".5" stop-color="#F1EADF"/><stop offset=".85" stop-color="#DDD0BF"/><stop offset="1" stop-color="#CBBBA7"/></radialGradient>'
    '<radialGradient id="mred" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#EE4552"/><stop offset="1" stop-color="#B71F2C"/></radialGradient>'
    '<radialGradient id="mnavy" cx="45%" cy="28%" r="80%"><stop offset="0" stop-color="#2A3B86"/><stop offset=".55" stop-color="#18245A"/><stop offset="1" stop-color="#0B1230"/></radialGradient>'
    '<linearGradient id="mlime" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B8EE5E"/><stop offset=".6" stop-color="#8CD234"/><stop offset="1" stop-color="#6DB321"/></linearGradient>'
    '<radialGradient id="mao" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".6" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>'
    '<radialGradient id="mmuzzle" cx="45%" cy="30%" r="75%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#F7F1E8"/><stop offset="1" stop-color="#E6DACB"/></radialGradient>'
    '<radialGradient id="mear" cx="45%" cy="40%" r="60%"><stop offset="0" stop-color="#EED8C6"/><stop offset="1" stop-color="#CDB09A"/></radialGradient>'
    '<radialGradient id="mpad" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="#F4E2D3"/><stop offset="1" stop-color="#D8BCA6"/></radialGradient>'
    '<radialGradient id="meye" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#6B4433"/><stop offset=".55" stop-color="#2A1A14"/><stop offset="1" stop-color="#120A07"/></radialGradient>'
    '<radialGradient id="mnose" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#7A4A36"/><stop offset=".6" stop-color="#4B2E22"/><stop offset="1" stop-color="#2E1A12"/></radialGradient>'
    '</defs>')


def g(cls, inner, origin=None):
    st = f' style="transform-origin:{origin[0]}px {origin[1]}px"' if origin else ''
    return f'<g class="{cls}"{st}>\n{inner}\n</g>'


def rig():
    s = []
    s.append('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 700" class="bear-svg" aria-hidden="true">')
    s.append(DEFS)
    FUR = 'url(#mfur)'

    s.append('<ellipse class="b-shadow" cx="300" cy="668" rx="200" ry="20" fill="#000" opacity=".18"/>')
    body = []
    # tors
    torso = "M195,372 C170,420 168,500 188,548 L412,548 C432,500 430,420 405,372 C370,350 230,350 195,372 Z"
    body.append(f'<clipPath id="mtorso"><path d="{torso}"/></clipPath>')
    body.append(f'<path d="{torso}" fill="url(#mnavy)" {SW}/>')
    body.append(f'<path clip-path="url(#mtorso)" d="M150,340 L450,340 L450,430 C400,452 360,432 300,446 C240,460 200,438 150,452 Z" fill="url(#mlime)"/>')
    # volum: costats foscos i ombra del cap sobre el pit
    body.append('<path clip-path="url(#mtorso)" d="M150,340 L230,340 C205,420 205,500 222,560 L150,560 Z" fill="#000" opacity=".16"/>')
    body.append('<path clip-path="url(#mtorso)" d="M450,340 L380,340 C402,420 402,500 386,560 L450,560 Z" fill="#000" opacity=".2"/>')
    body.append('<ellipse clip-path="url(#mtorso)" cx="300" cy="372" rx="160" ry="44" fill="url(#mao)"/>')
    body.append(f'<path clip-path="url(#mtorso)" d="M150,452 C200,438 240,460 300,446 C360,432 400,452 450,430" fill="none" stroke="{LIME_SH}" stroke-width="5"/>')
    body.append(f'<g clip-path="url(#mtorso)" fill="{LIME_SH}" opacity=".45"><ellipse cx="240" cy="405" rx="28" ry="12"/><ellipse cx="330" cy="398" rx="22" ry="10"/><ellipse cx="380" cy="420" rx="16" ry="8"/></g>')
    body.append(f'<path d="{torso}" fill="none" {SW}/>')
    body.append('<g transform="translate(362,420) scale(1.1)" fill="#fff" opacity=".95"><circle cx="8" cy="-10" r="4.5"/><path d="M-6,-14 C-2,-2 2,6 4,16 L8,16 C8,6 10,-2 20,-12 C12,-6 8,-2 6,0 C4,-4 0,-9 -6,-14 Z"/></g>')
    # pantalons
    shorts = "M186,530 C178,560 176,590 182,612 L292,616 L300,590 L308,616 L418,612 C424,590 422,560 414,530 Z"
    body.append(f'<clipPath id="mshorts"><path d="{shorts}"/></clipPath>')
    body.append(f'<path d="{shorts}" fill="url(#mnavy)" {SW}/>')
    body.append('<ellipse clip-path="url(#mshorts)" cx="300" cy="532" rx="130" ry="18" fill="url(#mao)"/>')
    body.append('<path clip-path="url(#mshorts)" d="M296,580 L304,580 L312,620 L288,620 Z" fill="#000" opacity=".25"/>')
    body.append(f'<g clip-path="url(#mshorts)" fill="{LIME}"><path d="M178,540 L200,540 L196,620 L174,620 Z"/><path d="M400,540 L422,540 L426,620 L404,620 Z"/></g>')
    body.append(f'<path d="{shorts}" fill="none" {SW}/>')
    body.append(f'<path d="M190,546 C260,556 340,556 410,546" fill="none" stroke="{NAVY_SH}" stroke-width="5" stroke-linecap="round"/>')

    feet = []
    for name, fx, rot in (('b-footL', 215, -0.22), ('b-footR', 385, 0.22)):
        f = [f'<path d="{tuft(fx, 630, 66, 54, n=20, amp=.09, rot=rot)}" fill="{FUR}" {SW}/>',
             f'<ellipse cx="{fx}" cy="638" rx="36" ry="30" fill="url(#mpad)" transform="rotate({math.degrees(rot):.0f} {fx} 638)"/>']
        for dx in (-21, 0, 21):
            f.append(f'<circle cx="{fx + dx * math.cos(rot):.1f}" cy="{610 + dx * math.sin(rot) + abs(dx) * 0.15:.1f}" r="7.5" fill="{PAD}"/>')
        feet.append(g(name, '\n'.join(f), (fx, 600)))

    arms = []
    for name, side in (('b-armL', -1), ('b-armR', 1)):
        sx = 300 + side * 120
        sleeve = (f"M{sx - side*10},372 C{sx + side*55},370 {sx + side*75},420 {sx + side*62},455 "
                  f"C{sx + side*35},462 {sx + side*5},450 {sx - side*12},432 Z")
        a = [f'<path d="{tuft(sx + side*50, 478, 38, 42, n=16, amp=.1)}" fill="{FUR}" {SW}/>',
             f'<path d="M{sx + side*38},486 q{side*10},8 {side*22},2" fill="none" stroke="{FUR_SH}" stroke-width="4" stroke-linecap="round"/>',
             f'<path d="{sleeve}" fill="{NAVY}" {SW}/>']
        arms.append(g(name, '\n'.join(a), (sx - side*5, 392)))

    head = []
    for ex, ey in ((172, 118), (428, 118)):
        head.append(f'<path d="{tuft(ex, ey, 60, 58, n=18, amp=.11)}" fill="{FUR}" {SW}/>')
        head.append(f'<ellipse cx="{ex + (12 if ex < 300 else -12)}" cy="{ey + 8}" rx="30" ry="30" fill="url(#mear)"/>')
    hp = tuft(300, 238, 172, 150, n=34, amp=.085)
    head.append(f'<clipPath id="mheadc"><path d="{hp}"/></clipPath>')
    head.append(f'<path d="{hp}" fill="{FUR}" {SW}/>')
    head.append('<ellipse clip-path="url(#mheadc)" cx="300" cy="392" rx="210" ry="96" fill="url(#mao)" opacity=".7"/>')
    head.append('<path clip-path="url(#mheadc)" d="M150,210 C160,140 220,100 290,94" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" opacity=".55"/>')
    head.append(B.fur_strokes(300, 222, 145, 120, 11, length=12, width=3, avoid=[(300, 292, 100, 80), (238, 226, 40, 40), (362, 226, 40, 40)]))
    head.append('<ellipse cx="300" cy="318" rx="92" ry="58" fill="url(#mao)" opacity=".45"/>')
    head.append(f'<path d="{tuft(300, 300, 86, 64, n=26, amp=.06)}" fill="url(#mmuzzle)" stroke="{FUR_SH}" stroke-width="3"/>')
    head.append('<ellipse class="b-blush" cx="200" cy="292" rx="26" ry="15" fill="#F2A7A0" opacity=".45"/>')
    head.append('<ellipse class="b-blush" cx="400" cy="292" rx="26" ry="15" fill="#F2A7A0" opacity=".45"/>')
    # ulls oberts / feliços (^ ^)
    for side, ex in (('L', 238), ('R', 362)):
        head.append(g(f'b-eye b-eye-open b-eye{side}',
                      f'<ellipse cx="{ex}" cy="226" rx="17" ry="20" fill="url(#meye)"/>'
                      f'<circle class="b-glint" cx="{ex + 5}" cy="219" r="6" fill="#fff"/>'
                      f'<circle cx="{ex - 6}" cy="234" r="2.8" fill="#fff" opacity=".85"/>', (ex, 226)))
        head.append(g(f'b-eye b-eye-happy b-eyeH{side}',
                      f'<path d="M{ex-19},232 Q{ex},206 {ex+19},232" fill="none" stroke="{OUT}" stroke-width="8" stroke-linecap="round"/>'))
    head.append(f'<path class="b-brow b-browL" d="M214,192 Q236,180 258,190" fill="none" stroke="{FUR_SH}" stroke-width="6" stroke-linecap="round" style="transform-origin:236px 188px"/>')
    head.append(f'<path class="b-brow b-browR" d="M342,190 Q364,180 386,192" fill="none" stroke="{FUR_SH}" stroke-width="6" stroke-linecap="round" style="transform-origin:364px 188px"/>')
    head.append(f'<path d="M268,268 C268,250 332,250 332,268 C332,288 312,300 300,300 C288,300 268,288 268,268 Z" fill="url(#mnose)" stroke="{OUT}" stroke-width="5"/>')
    head.append('<ellipse cx="288" cy="262" rx="12" ry="6.5" fill="#fff" opacity=".7"/>')
    head.append('<circle cx="312" cy="268" r="3" fill="#fff" opacity=".45"/>')
    # boques
    head.append(g('b-mouth b-mouth-smile',
                  f'<path d="M300,300 L300,316" stroke="{OUT}" stroke-width="5" stroke-linecap="round"/>'
                  f'<path d="M268,318 Q284,340 300,318 Q316,340 332,318" fill="none" stroke="{OUT}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'))
    head.append(g('b-mouth b-mouth-open',
                  f'<path d="M300,300 L300,312" stroke="{OUT}" stroke-width="5" stroke-linecap="round"/>'
                  f'<path d="M270,316 Q300,312 330,316 Q326,356 300,358 Q274,356 270,316 Z" fill="#7A2E2E" stroke="{OUT}" stroke-width="5" stroke-linejoin="round"/>'
                  '<path d="M282,344 Q300,334 318,344 Q312,354 300,354 Q288,354 282,344 Z" fill="#E77B7B"/>', (300, 316)))
    head.append(g('b-mouth b-mouth-o',
                  f'<path d="M300,300 L300,312" stroke="{OUT}" stroke-width="5" stroke-linecap="round"/>'
                  f'<ellipse cx="300" cy="330" rx="13" ry="16" fill="#7A2E2E" stroke="{OUT}" stroke-width="5"/>'))
    # potes davant de la cara (per als nervis: tapar-se els ulls o mossegar-se les ungles)
    head.append(g('b-hands b-hands-eyes',
                  f'<path d="{tuft(232, 238, 44, 40, n=16, amp=.1)}" fill="{FUR}" {SW}/>'
                  f'<path d="{tuft(368, 238, 44, 40, n=16, amp=.1)}" fill="{FUR}" {SW}/>'
                  f'<path d="M212,246 q10,8 22,4 M348,250 q12,4 22,-4" fill="none" stroke="{FUR_SH}" stroke-width="4" stroke-linecap="round"/>'))
    head.append(g('b-hands b-hands-mouth',
                  f'<path d="{tuft(326, 338, 36, 32, n=14, amp=.1)}" fill="{FUR}" {SW}/>'
                  f'<path d="M310,344 q8,6 18,3" fill="none" stroke="{FUR_SH}" stroke-width="4" stroke-linecap="round"/>'))
    # gorro de Pare Noel (només amb el tema de Nadal)
    hat = [
        f'<path d="M168,118 C190,40 280,8 360,22 C410,30 450,60 470,96 C440,86 420,86 400,96 C380,70 330,58 300,70 C250,86 214,104 200,120 Z" fill="url(#mred)" {SW}/>',
        f'<path d="M352,24 C410,10 462,36 486,96 L470,100 C452,60 412,40 362,44 Z" fill="url(#mred)" {SW}/>',
        f'<path d="{tuft(486, 104, 26, 26, n=12, amp=.16)}" fill="{WHITE}" stroke="{OUT}" stroke-width="5"/>',
        f'<path d="{tuft(298, 116, 142, 26, n=26, amp=.16)}" fill="{WHITE}" stroke="{OUT}" stroke-width="5"/>',
    ]
    head.append(g('b-xmas b-hat', '\n'.join(hat)))

    # bufanda de Nadal (vermella amb ratlles verdes)
    scarf = [
        f'<path d="M206,372 C250,398 350,398 394,372 L398,398 C350,424 250,424 202,398 Z" fill="{RED}" {SW}/>',
        f'<path d="M226,388 L232,410 M262,394 L266,416 M300,396 L300,418 M338,394 L334,416 M374,388 L368,410" stroke="{LIME}" stroke-width="7"/>',
        f'<path d="M332,404 L352,404 L366,486 L338,490 Z" fill="{RED}" {SW}/>',
        f'<path d="M340,432 L360,430 M344,458 L364,456" stroke="{LIME}" stroke-width="7"/>',
        f'<path d="M338,490 l-4,14 M346,489 l-2,15 M354,488 l0,15 M362,487 l2,14" stroke="{RED_SH}" stroke-width="4" stroke-linecap="round"/>',
    ]

    s.append(g('b-root', '\n'.join([
        g('b-body', '\n'.join(body) + '\n' + '\n'.join(feet)),
        '\n'.join(arms),
        g('b-xmas b-scarf', '\n'.join(scarf)),
        g('b-head', '\n'.join(head), (300, 372)),
    ]), (300, 650)))
    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/marcador-balmes/assets/mascota.svg'
    import os; os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, 'w').write(rig())
    print(out)
