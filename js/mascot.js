/* ============================================================
   Mascota animada: l'ós de l'equip celebra (o pateix!) el partit.
   - Detecta què ha passat (tir lliure, cistella, triple, ratxa, avantatge,
     empat, remuntada, ratxa del rival, final ajustat).
   - Cada situació combina a l'atzar entrada, acció, expressió, objectes i text:
     hi ha centenars de combinacions i mai repeteix la mateixa seguida.
   - L'"atzar" surt del resultat del partit: tots els pares veuen la mateixa animació.
   ============================================================ */

import * as B3 from './bear3d.js?v=18';

const SVG_URL = 'assets/mascota.svg?v=18';
let svgText = null;
const svgReady = fetch(SVG_URL).then((r) => r.text()).then((t) => { svgText = t; }).catch(() => {});

/* ---------- Atzar reproduïble ---------- */
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  let a = typeof seed === 'number' ? seed : hashStr(String(seed));
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const lastPicks = {};
function pickFresh(r, key, arr) {
  let i = Math.floor(r() * arr.length);
  if (arr.length > 1 && lastPicks[key] === arr[i]) i = (i + 1) % arr.length;
  lastPicks[key] = arr[i];
  return arr[i];
}

/* ---------- Catàleg ---------- */
const TEXTS = {
  ft: ['+1!', 'TIR LLIURE!', 'UN MÉS!', 'BÉ!', 'UN PUNTET!', 'VAMOS!'],
  two: ['CISTELLA!', 'A DINS!', 'BONA!', 'QUINA JUGADA!', '+2!', 'OLÉ!', 'MOLT BÉ!', 'SOM-HI!'],
  three: ['TRIPLE!!', 'TRIPLAZO!', 'BOMBA DE 3!', '3 PUNTS!', 'QUIN TRIPLE!', 'DES DE LLUNY!', 'TRIPLE DE MANUAL!'],
  streak: ['EN RATXA! 🔥', 'IMPARABLES!', 'GRAN PARCIAL!', 'ON FIRE!', 'VA VA VAAAAI!', 'GRANDEEEES!'],
  lead: ['AL DAVANT!', 'JA GUANYEM!', 'SOM-HI!', 'PASSEM AL DAVANT!'],
  comeback: ['REMUNTADA!', 'SÍ SE PUEDE!', 'VAAA QUE HO TENIM!', 'TORNEM A MANAR!'],
  tie: ['EMPAT!', 'TOT IGUALAT!', 'TORNEM A SER-HI!', 'IGUALEM!'],
  rivalStreak: ['VINGA, QUE PODEM!', 'AMUNT BALMES!', 'DEFENSA!', 'CAP AMUNT, EQUIP!', 'ÀNIMS!', 'NO PASSA RES!'],
  nervous: ['QUINS NERVIS!', 'AI, AI, AI...', 'NO PUC MIRAR!', 'QUINA EMOCIÓ!', 'EL COR A MIL!', 'QUIN PATIMENT!'],
};
const XMAS_TEXTS = {
  two: ['FUM, FUM, FUM!', 'BON NADAL!'],
  three: ['TRIPLASSO DE NADAL!', 'TOMA REGALET DE 3!'],
  streak: ['CAGA, TIÓ! 🔥'],
};

// Mida, i què hi encaixa, per a cada situació (de menys a més important)
const EVENTS = {
  ft:          { size: 's', prio: 1, dur: 2300, expr: ['happy', 'wink', 'joy'], acts: ['hop', 'wave', 'nod', 'thumbs', 'wiggle'], props: ['plus', 'stars', 'none', 'ball'] },
  two:         { size: 's', prio: 2, dur: 2600, expr: ['joy', 'cheer', 'happy', 'wink'], acts: ['hop', 'wave', 'armsUp', 'dance', 'wiggle', 'clap', 'spin'], props: ['ball', 'stars', 'plus', 'snow', 'hearts'] },
  three:       { size: 'm', prio: 4, dur: 3200, expr: ['cheer', 'joy', 'wow'], acts: ['jump', 'flip', 'armsUp', 'dance', 'spin', 'pump'], props: ['ball', 'three', 'stars', 'snow', 'fireworks'] },
  tie:         { size: 'm', prio: 5, dur: 3000, expr: ['cheer', 'joy', 'wow'], acts: ['pump', 'jump', 'clap', 'armsUp'], props: ['stars', 'none', 'hearts'] },
  lead:        { size: 'm', prio: 6, dur: 3200, expr: ['joy', 'cheer', 'wink'], acts: ['jump', 'dance', 'armsUp', 'spin', 'flip'], props: ['stars', 'fireworks', 'snow', 'ball'] },
  comeback:    { size: 'l', prio: 8, dur: 3800, expr: ['joy', 'cheer'], acts: ['flip', 'jump', 'dance', 'armsUp'], props: ['fireworks', 'stars', 'fire'] },
  streak:      { size: 'l', prio: 9, dur: 3800, expr: ['joy', 'cheer'], acts: ['jump', 'dance', 'flip', 'spin', 'pump'], props: ['fire', 'fireworks', 'stars', 'snow'] },
  rivalStreak: { size: 'm', prio: 3, dur: 3000, expr: ['cheer', 'happy'], acts: ['clap', 'pump', 'wave', 'armsUp'], props: ['hearts', 'none', 'stars'] },
  nervous:     { size: 'm', prio: 3, dur: 3400, expr: ['nervous'], acts: ['shake', 'nails', 'peek', 'sweat'], props: ['sweat', 'none'] },
};
/* Animacions de l'ós 3D per a cada situació (es tria una a l'atzar) */
const CLIPS3D = {
  ft: [{ clip: 'jump' }, { clip: 'clap', from: 'rand' }, { clip: 'heart_pose' }, { clip: 'wave_goodbye_02', from: 'rand' }, { clip: 'laugh_01' }],
  two: [{ clip: 'basketball_shot' }, { clip: 'crossover_dribble', from: 'rand' }, { clip: 'dance_05' }, { clip: 'jump', speed: 1.1 }, { clip: 'laugh_01' }, { clip: 'clap', from: 'rand' }],
  three: [{ clip: 'flip', speed: 1.3 }, { clip: 'basketball_shot', speed: 1.15 }, { clip: 'cheer', from: 'rand' }, { clip: 'dance_04', from: 'rand' }],
  tie: [{ clip: 'cheer', from: 'rand' }, { clip: 'clap', from: 'rand' }, { clip: 'dance_05' }, { clip: 'laugh_01' }],
  lead: [{ clip: 'dance_02', from: 'rand' }, { clip: 'dance_03', from: 'rand' }, { clip: 'cheer', from: 'rand' }, { clip: 'heart_pose' }, { clip: 'dance_06', from: 'rand' }],
  comeback: [{ clip: 'flip', speed: 1.15 }, { clip: 'run', speed: 1.2 }, { clip: 'dance_01', from: 'rand' }, { clip: 'cheer', from: 'rand' }],
  streak: [{ clip: 'run', speed: 1.25 }, { clip: 'dance_04', from: 'rand' }, { clip: 'dance_06', from: 'rand' }, { clip: 'dance_01', from: 'rand' }, { clip: 'flip', speed: 1.15 }],
  rivalStreak: [{ clip: 'clap', from: 'rand' }, { clip: 'cheer', from: 'rand' }, { clip: 'wave_goodbye_02', from: 'rand' }],
  nervous: [{ clip: 'cover_eyes' }, { clip: 'afraid', speed: 0.9 }, { clip: 'look_around', from: 'rand' }, { clip: 'wait', from: 'rand' }],
  win: [{ clip: 'dance_01', from: 'rand' }, { clip: 'dance_02', from: 'rand' }, { clip: 'cheer', from: 'rand' }, { clip: 'dance_03', from: 'rand' }],
  loss: [{ clip: 'defeat_02' }, { clip: 'bow' }],
  tieEnd: [{ clip: 'bow' }, { clip: 'heart_pose' }],
};
export const load3D = () => B3.load();
export const clips3D = () => B3.clipNames();

/* Ós per a l'efecte final: 3D si es pot, si no 2D */
export function finalBear(slot, result) {
  if (B3.isReady()) {
    const host = document.createElement('div');
    host.className = 'bear3d fx-bear3d';
    slot.appendChild(host);
    const list = CLIPS3D[result === 'win' ? 'win' : result === 'loss' ? 'loss' : 'tieEnd'];
    B3.play(host, list[Math.floor(Math.random() * list.length)], 60000);
    return () => B3.stop();
  }
  const bear = bearElement(result === 'win' ? 'joy' : result === 'tie' ? 'wink' : 'happy', `fx-bear ${result === 'win' ? 'loop-jump' : 'loop-hug'}`);
  if (bear.innerHTML) slot.appendChild(bear);
  return () => {};
}

/* Galeria (mode demo): mostrar una animació concreta */
export function previewClip(name) {
  return play('__preview', name);
}

const ENTRANCES = { s: ['up', 'left', 'right', 'peek'], m: ['up', 'drop', 'left', 'right', 'spin'], l: ['drop', 'up', 'spin', 'left', 'right'] };
const SIZES = { s: 'min(38dvh, 28vw)', m: 'min(50dvh, 36vw)', l: 'min(64dvh, 46vw)' };

/* ---------- Capa ---------- */
let layer = null;
function ensureLayer() {
  if (layer) return layer;
  layer = document.createElement('div');
  layer.className = 'mascot-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  return layer;
}

export function bearElement(expr = 'happy', cls = '') {
  const d = document.createElement('div');
  d.className = `bear ex-${expr} ${cls}`;
  d.innerHTML = svgText || '';
  return d;
}

/* ---------- Cua ---------- */
let busy = false;
let pending = null;
export async function play(event, seed, opts = {}) {
  if (!EVENTS[event] && event !== '__preview') return;
  await svgReady;
  if (!svgText) return;
  if (busy) {
    if (!pending || (EVENTS[event]?.prio ?? 9) >= (EVENTS[pending.event]?.prio ?? 9)) pending = { event, seed, opts };
    return;
  }
  busy = true;
  try { await run(event, seed, opts); } finally {
    busy = false;
    if (pending) { const p = pending; pending = null; play(p.event, p.seed, p.opts); }
  }
}

/* ---------- Una animació ---------- */
function run(event, seed, { xmas = document.body.classList.contains('xmas'), prop: forceProp = null } = {}) {
  const preview = event === '__preview';
  const previewClipName = preview ? seed : null;
  if (preview) { event = 'lead'; seed = Math.random(); }
  const ev = EVENTS[event];
  const r = rng(`${seed}|${event}`);
  const expr = pickFresh(r, event + 'e', ev.expr);
  const act = pickFresh(r, event + 'a', ev.acts);
  let prop = pickFresh(r, event + 'p', ev.props);
  if (prop === 'snow' && !xmas) prop = 'stars';
  if (forceProp) prop = forceProp;
  let entrance = pick(r, ENTRANCES[ev.size]);
  if (entrance === 'peek' && B3.isReady()) entrance = 'up';   // l'ós 3D sempre sencer
  const texts = TEXTS[event].concat(xmas && XMAS_TEXTS[event] ? XMAS_TEXTS[event] : []);
  const text = pickFresh(r, event + 't', texts);
  const dur = ev.dur;

  const L = ensureLayer();
  const stage = document.createElement('div');
  stage.className = `mascot-stage size-${ev.size}`;
  if (ev.size === 'l') stage.classList.add('dim');
  const wrap = document.createElement('div');
  wrap.className = B3.isReady() ? 'mascot is3d' : 'mascot';
  wrap.style.setProperty('--mw', SIZES[ev.size]);
  // Ós 3D si està carregat; si no, l'ós 2D articulat
  const use3D = B3.isReady() && (preview || !!CLIPS3D[event]);
  let bear;
  if (use3D) {
    bear = document.createElement('div');
    bear.className = 'bear3d';
  } else bear = bearElement(expr);
  wrap.appendChild(bear);
  const bubble = document.createElement('div');
  bubble.className = `mascot-text t-${event}`;
  bubble.textContent = preview ? previewClipName : text;
  stage.append(wrap, bubble);
  L.appendChild(stage);

  if (use3D) {
    const spec = preview ? { clip: previewClipName, from: 0 } : pickFresh(r, event + '3d', CLIPS3D[event]);
    requestAnimationFrame(() => B3.play(bear, spec, dur, r));
  }
  const q = (c) => (use3D ? null : bear.querySelector(c));
  const parts = { root: q('.b-root'), head: q('.b-head'), armL: q('.b-armL'), armR: q('.b-armR'), footL: q('.b-footL'), footR: q('.b-footR') };
  const anims = [];
  const A = (el, kf, o) => { if (el) anims.push(el.animate(kf, { fill: 'both', ...o })); };

  // Entrada i sortida (la caixa que conté l'ós)
  const IN = 480, OUT = 420, hold = dur - IN - OUT;
  const enter = {
    up: [{ transform: 'translate(-50%, 110%)' }, { transform: 'translate(-50%, -6%)', offset: .75 }, { transform: 'translate(-50%, 0)' }],
    drop: [{ transform: 'translate(-50%, -140vh)' }, { transform: 'translate(-50%, 4%)', offset: .7 }, { transform: 'translate(-50%, -3%)', offset: .85 }, { transform: 'translate(-50%, 0)' }],
    left: [{ transform: 'translate(calc(-50% - 70vw), 0) rotate(-20deg)' }, { transform: 'translate(-48%, 0) rotate(6deg)', offset: .8 }, { transform: 'translate(-50%, 0)' }],
    right: [{ transform: 'translate(calc(-50% + 70vw), 0) rotate(20deg)' }, { transform: 'translate(-52%, 0) rotate(-6deg)', offset: .8 }, { transform: 'translate(-50%, 0)' }],
    spin: [{ transform: 'translate(-50%, 0) scale(0) rotate(-540deg)' }, { transform: 'translate(-50%, 0) scale(1.08) rotate(10deg)', offset: .8 }, { transform: 'translate(-50%, 0) scale(1)' }],
    peek: [{ transform: 'translate(-50%, 70%)' }, { transform: 'translate(-50%, 18%)' }],
  }[entrance];
  const restT = entrance === 'peek' ? 'translate(-50%, 18%)' : 'translate(-50%, 0)';
  const exitT = {
    up: 'translate(-50%, 120%)', drop: 'translate(-50%, -140vh)', left: 'translate(calc(-50% + 70vw), 0) rotate(20deg)',
    right: 'translate(calc(-50% - 70vw), 0) rotate(-20deg)', spin: 'translate(-50%, 0) scale(0) rotate(540deg)', peek: 'translate(-50%, 80%)',
  }[entrance];
  A(wrap, enter, { duration: IN, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
  A(wrap, [{ transform: restT }, { transform: exitT }], { duration: OUT, delay: IN + hold, easing: 'cubic-bezier(.5,0,.8,.3)', fill: 'forwards' });

  // Acció durant l'estona que es veu
  const D = { delay: IN * 0.6, duration: hold + IN * 0.4 };
  const loop = (kf, ms, extra = {}) => ({ ...D, iterations: Math.max(1, Math.round(D.duration / ms)), duration: ms, ...extra });
  const upL = 'rotate(112deg)', upR = 'rotate(-112deg)';
  switch (act) {
    case 'hop':
      A(parts.root, [{ transform: 'translateY(0)' }, { transform: 'translateY(-9%) scaleY(1.03)' }, { transform: 'translateY(0) scaleY(.97)' }], loop(null, 520, { easing: 'ease-in-out' }));
      A(parts.armR, [{ transform: 'rotate(0)' }, { transform: 'rotate(-70deg)' }, { transform: 'rotate(0)' }], loop(null, 520));
      break;
    case 'jump':
      A(parts.root, [{ transform: 'translateY(0) scaleY(1)' }, { transform: 'translateY(2%) scaleY(.9)', offset: .15 }, { transform: 'translateY(-26%) scaleY(1.05)', offset: .5 }, { transform: 'translateY(0) scaleY(.92)', offset: .85 }, { transform: 'translateY(0) scaleY(1)' }], loop(null, 760));
      A(parts.armL, [{ transform: 'rotate(20deg)' }, { transform: upL, offset: .5 }, { transform: 'rotate(20deg)' }], loop(null, 760));
      A(parts.armR, [{ transform: 'rotate(-20deg)' }, { transform: upR, offset: .5 }, { transform: 'rotate(-20deg)' }], loop(null, 760));
      A(parts.footL, [{ transform: 'rotate(0)' }, { transform: 'rotate(-18deg)', offset: .5 }, { transform: 'rotate(0)' }], loop(null, 760));
      A(parts.footR, [{ transform: 'rotate(0)' }, { transform: 'rotate(18deg)', offset: .5 }, { transform: 'rotate(0)' }], loop(null, 760));
      break;
    case 'flip':
      A(parts.root, [{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(4%) rotate(0) scaleY(.88)', offset: .15 }, { transform: 'translateY(-40%) rotate(180deg)', offset: .55 }, { transform: 'translateY(0) rotate(360deg) scaleY(.92)', offset: .9 }, { transform: 'translateY(0) rotate(360deg)' }], { ...D, duration: Math.min(1300, D.duration), easing: 'ease-in-out' });
      A(parts.armL, [{ transform: 'rotate(0)' }, { transform: upL }], { delay: D.delay, duration: 400 });
      A(parts.armR, [{ transform: 'rotate(0)' }, { transform: upR }], { delay: D.delay, duration: 400 });
      break;
    case 'armsUp':
      A(parts.armL, [{ transform: 'rotate(0)' }, { transform: upL, offset: .25 }, { transform: 'rotate(95deg)', offset: .5 }, { transform: upL, offset: .75 }, { transform: 'rotate(100deg)' }], { ...D, easing: 'ease-in-out' });
      A(parts.armR, [{ transform: 'rotate(0)' }, { transform: upR, offset: .25 }, { transform: 'rotate(-95deg)', offset: .5 }, { transform: upR, offset: .75 }, { transform: 'rotate(-100deg)' }], { ...D, easing: 'ease-in-out' });
      A(parts.root, [{ transform: 'translateY(0)' }, { transform: 'translateY(-5%)' }, { transform: 'translateY(0)' }], loop(null, 600));
      break;
    case 'dance':
      A(parts.root, [{ transform: 'rotate(-8deg) translateX(-2%)' }, { transform: 'rotate(8deg) translateX(2%)' }], loop(null, 360, { direction: 'alternate', easing: 'ease-in-out' }));
      A(parts.head, [{ transform: 'rotate(10deg)' }, { transform: 'rotate(-10deg)' }], loop(null, 360, { direction: 'alternate', easing: 'ease-in-out' }));
      A(parts.armL, [{ transform: 'rotate(30deg)' }, { transform: upL }], loop(null, 360, { direction: 'alternate' }));
      A(parts.armR, [{ transform: 'rotate(-110deg)' }, { transform: 'rotate(-30deg)' }], loop(null, 360, { direction: 'alternate' }));
      A(parts.footL, [{ transform: 'translateY(0)' }, { transform: 'translateY(-6%)' }], loop(null, 360, { direction: 'alternate' }));
      A(parts.footR, [{ transform: 'translateY(-6%)' }, { transform: 'translateY(0)' }], loop(null, 360, { direction: 'alternate' }));
      break;
    case 'spin':
      A(parts.root, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(-1)' }, { transform: 'scaleX(1)' }], loop(null, 700, { easing: 'ease-in-out' }));
      A(parts.armL, [{ transform: 'rotate(0)' }, { transform: 'rotate(80deg)' }], { ...D, duration: 300 });
      A(parts.armR, [{ transform: 'rotate(0)' }, { transform: 'rotate(-80deg)' }], { ...D, duration: 300 });
      break;
    case 'pump':
      A(parts.armR, [{ transform: 'rotate(-40deg)' }, { transform: 'rotate(-150deg)' }], loop(null, 300, { direction: 'alternate', easing: 'ease-in-out' }));
      A(parts.armL, [{ transform: 'rotate(10deg)' }, { transform: 'rotate(30deg)' }], loop(null, 300, { direction: 'alternate' }));
      A(parts.root, [{ transform: 'translateY(0)' }, { transform: 'translateY(-4%)' }], loop(null, 300, { direction: 'alternate' }));
      break;
    case 'wave':
      A(parts.armR, [{ transform: 'rotate(-125deg)' }, { transform: 'rotate(-95deg)' }], loop(null, 260, { direction: 'alternate', easing: 'ease-in-out' }));
      A(parts.head, [{ transform: 'rotate(-6deg)' }, { transform: 'rotate(6deg)' }], loop(null, 520, { direction: 'alternate', easing: 'ease-in-out' }));
      break;
    case 'nod':
      A(parts.head, [{ transform: 'rotate(0) translateY(0)' }, { transform: 'rotate(4deg) translateY(3%)' }], loop(null, 280, { direction: 'alternate' }));
      A(parts.armL, [{ transform: 'rotate(0)' }, { transform: 'rotate(55deg)' }], loop(null, 560, { direction: 'alternate' }));
      break;
    case 'thumbs':
      A(parts.armR, [{ transform: 'rotate(0)' }, { transform: 'rotate(-75deg)', offset: .3 }, { transform: 'rotate(-80deg)' }], { ...D, easing: 'cubic-bezier(.2,1.6,.4,1)' });
      A(parts.root, [{ transform: 'rotate(0)' }, { transform: 'rotate(-5deg)' }], loop(null, 600, { direction: 'alternate' }));
      break;
    case 'wiggle':
      A(parts.root, [{ transform: 'rotate(-4deg) scaleY(1)' }, { transform: 'rotate(4deg) scaleY(.96)' }], loop(null, 220, { direction: 'alternate' }));
      A(parts.armL, [{ transform: 'rotate(10deg)' }, { transform: 'rotate(40deg)' }], loop(null, 220, { direction: 'alternate' }));
      A(parts.armR, [{ transform: 'rotate(-40deg)' }, { transform: 'rotate(-10deg)' }], loop(null, 220, { direction: 'alternate' }));
      break;
    case 'clap':
      A(parts.armL, [{ transform: 'rotate(10deg)' }, { transform: 'rotate(-55deg)' }], loop(null, 220, { direction: 'alternate', easing: 'ease-in' }));
      A(parts.armR, [{ transform: 'rotate(-10deg)' }, { transform: 'rotate(55deg)' }], loop(null, 220, { direction: 'alternate', easing: 'ease-in' }));
      A(parts.head, [{ transform: 'rotate(-4deg)' }, { transform: 'rotate(4deg)' }], loop(null, 440, { direction: 'alternate' }));
      break;
    case 'shake':
      bear.classList?.add('hands-eyes');
      A(parts.root, [{ transform: 'translateX(-1.2%) rotate(-1.5deg)' }, { transform: 'translateX(1.2%) rotate(1.5deg)' }], loop(null, 70, { direction: 'alternate' }));
      A(parts.armL, [{ transform: 'rotate(0)' }, { transform: 'rotate(150deg)' }], { ...D, duration: 350 });
      A(parts.armR, [{ transform: 'rotate(0)' }, { transform: 'rotate(-150deg)' }], { ...D, duration: 350 });
      break;
    case 'nails':
      bear.classList?.add('hands-mouth');
      A(q('.b-hands-mouth'), [{ transform: 'translateY(0)' }, { transform: 'translateY(-1.5%)' }], loop(null, 120, { direction: 'alternate' }));
      {
        const n = Math.max(4, Math.round(D.duration / 120));
        const kf = [{ transform: 'rotate(0)', offset: 0 }];
        for (let i = 1; i <= n; i++) kf.push({ transform: `rotate(${i % 2 ? -150 : -156}deg)`, offset: Math.min(1, 0.12 + (0.88 * i) / n) });
        A(parts.armR, kf, D);
      }
      A(parts.root, [{ transform: 'translateX(-.6%)' }, { transform: 'translateX(.6%)' }], loop(null, 90, { direction: 'alternate' }));
      break;
    case 'peek':
      bear.classList?.add('hands-eyes');
      A(q('.b-hands-eyes'), [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 1, offset: .7 }, { opacity: 0 }], loop(null, 1400));
      A(parts.root, [{ transform: 'translateY(0)' }, { transform: 'translateY(30%)', offset: .4 }, { transform: 'translateY(30%)', offset: .6 }, { transform: 'translateY(0)' }], loop(null, 1400, { easing: 'ease-in-out' }));
      A(parts.armL, [{ transform: 'rotate(0)' }, { transform: 'rotate(150deg)', offset: .3 }, { transform: 'rotate(150deg)', offset: .7 }, { transform: 'rotate(0)' }], loop(null, 1400));
      A(parts.armR, [{ transform: 'rotate(0)' }, { transform: 'rotate(-150deg)', offset: .3 }, { transform: 'rotate(-150deg)', offset: .7 }, { transform: 'rotate(0)' }], loop(null, 1400));
      break;
    case 'sweat':
      A(parts.root, [{ transform: 'translateX(-.8%)' }, { transform: 'translateX(.8%)' }], loop(null, 80, { direction: 'alternate' }));
      A(parts.head, [{ transform: 'rotate(-5deg)' }, { transform: 'rotate(5deg)' }], loop(null, 700, { direction: 'alternate', easing: 'ease-in-out' }));
      A(parts.armL, [{ transform: 'rotate(0)' }, { transform: 'rotate(-60deg)' }], loop(null, 700, { direction: 'alternate' }));
      break;
  }
  if (event === 'nervous') prop = prop === 'none' ? 'sweat' : prop;

  // Objectes que acompanyen
  addProp(stage, prop, { event, r, D, dur, xmas });

  // Text
  A(bubble, [
    { transform: 'translate(-50%, 0) scale(0) rotate(-12deg)', opacity: 0 },
    { transform: 'translate(-50%, 0) scale(1.25) rotate(4deg)', opacity: 1, offset: .5 },
    { transform: 'translate(-50%, 0) scale(1) rotate(-3deg)', opacity: 1 },
  ], { delay: IN * 0.5, duration: 420, easing: 'cubic-bezier(.2,1.6,.4,1)' });
  A(bubble, [{ opacity: 1 }, { opacity: 0, transform: 'translate(-50%, -40%) scale(.8)' }], { delay: dur - 380, duration: 300, fill: 'forwards' });
  if (ev.size === 'l') A(stage, [{ backgroundColor: 'rgba(3,3,42,0)' }, { backgroundColor: 'rgba(3,3,42,.45)', offset: .15 }, { backgroundColor: 'rgba(3,3,42,.45)', offset: .85 }, { backgroundColor: 'rgba(3,3,42,0)' }], { duration: dur });

  return new Promise((res) => setTimeout(() => { if (use3D) B3.stop(); stage.remove(); res(); }, dur + 60));
}

/* ---------- Objectes ---------- */
/* Pilota de bàsquet (amb volum) */
const BALL = `<svg viewBox="0 0 100 100"><defs><radialGradient id="bg" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#FFB066"/><stop offset=".55" stop-color="#EE7A1F"/><stop offset="1" stop-color="#A4470A"/></radialGradient></defs>
<circle cx="50" cy="50" r="46" fill="url(#bg)" stroke="#3A1A08" stroke-width="3.5"/>
<g fill="none" stroke="#3A1A08" stroke-width="3.2" stroke-linecap="round"><path d="M4,52 Q50,40 96,52"/><path d="M52,4 Q40,50 52,96"/><path d="M17,17 C38,32 40,68 20,86"/><path d="M83,15 C62,32 60,68 82,86"/></g>
<ellipse cx="34" cy="28" rx="13" ry="8" fill="#fff" opacity=".28" transform="rotate(-30 34 28)"/></svg>`;

/* Cistella en dues capes: darrere (tauler + part de darrere del cèrcol) i davant (part de davant + xarxa) */
const RIM = { cx: 100, cy: 124, rx: 46, ry: 11 };
function hoopBack() {
  return `<svg viewBox="0 0 200 215"><defs>
    <linearGradient id="board" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#DDE3EF"/></linearGradient></defs>
    <rect x="8" y="2" width="184" height="114" rx="10" fill="url(#board)" stroke="#2B2233" stroke-width="5"/>
    <rect x="17" y="11" width="166" height="96" rx="5" fill="none" stroke="#1F3685" stroke-width="5"/>
    <path d="M24,20 L60,20" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>
    <rect x="70" y="44" width="60" height="46" fill="none" stroke="#D62C3A" stroke-width="6"/>
    <rect x="90" y="108" width="20" height="14" rx="2" fill="#5A5F6B" stroke="#2B2233" stroke-width="3"/>
    <path d="M${RIM.cx - RIM.rx},${RIM.cy} A${RIM.rx},${RIM.ry} 0 0 1 ${RIM.cx + RIM.rx},${RIM.cy}" fill="none" stroke="#B4500E" stroke-width="7" stroke-linecap="round"/>
  </svg>`;
}
function hoopFront() {
  // xarxa de rombes
  const rows = 5, cols = 9, top = RIM.cy + 2, bot = 200;
  const pts = [];
  for (let k = 0; k <= rows; k++) {
    const t = k / rows, y = top + (bot - top) * t;
    const half = RIM.rx * (1 - 0.42 * t);
    pts.push(Array.from({ length: cols }, (_, i) => [RIM.cx - half + (2 * half * i) / (cols - 1), y + Math.sin((i / (cols - 1)) * Math.PI) * RIM.ry * (1 - t) * 0.9]));
  }
  let net = '';
  for (let k = 0; k < rows; k++) for (let i = 0; i < cols; i++) {
    const a = pts[k][i];
    if (i > 0) { const b = pts[k + 1][i - 1]; net += `M${a[0].toFixed(1)},${a[1].toFixed(1)} L${b[0].toFixed(1)},${b[1].toFixed(1)} `; }
    if (i < cols - 1) { const b = pts[k + 1][i + 1]; net += `M${a[0].toFixed(1)},${a[1].toFixed(1)} L${b[0].toFixed(1)},${b[1].toFixed(1)} `; }
  }
  return `<svg viewBox="0 0 200 215">
    <g class="net"><path d="${net}" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".92"/></g>
    <path d="M${RIM.cx - RIM.rx},${RIM.cy} A${RIM.rx},${RIM.ry} 0 0 0 ${RIM.cx + RIM.rx},${RIM.cy}" fill="none" stroke="#F07B22" stroke-width="7" stroke-linecap="round"/>
    <path d="M${RIM.cx - RIM.rx + 6},${RIM.cy + 4} A${RIM.rx},${RIM.ry} 0 0 0 ${RIM.cx + RIM.rx - 10},${RIM.cy + 6}" fill="none" stroke="#FFC48A" stroke-width="2" opacity=".7"/>
  </svg>`;
}

/* Tir a cistella amb física: paràbola, efecte de profunditat i xarxa que es mou */
function shotProp(stage, t0, r) {
  const W = innerWidth, H = innerHeight;
  const hw = Math.min(H * 0.2, W * 0.15);           // amplada de la cistella
  const s = hw / 200;
  const hx = W / 2 + (r() < 0.5 ? -1 : 1) * W * 0.03, hy = H * 0.24;   // cantonada de dalt de la cistella
  const left = hx - hw / 2;
  const mkLayer = (cls, html, z) => { const e = document.createElement('div'); e.className = `mprop hoop-layer ${cls}`; e.innerHTML = html; Object.assign(e.style, { left: `${left}px`, top: `${hy}px`, width: `${hw}px`, zIndex: z }); stage.appendChild(e); return e; };
  const back = mkLayer('hoop-back', hoopBack(), 1);
  const ball = document.createElement('div'); ball.className = 'mprop ball2'; ball.innerHTML = BALL; stage.appendChild(ball);
  const front = mkLayer('hoop-front', hoopFront(), 3);
  const net = front.querySelector('.net');
  net.style.transformOrigin = `${RIM.cx}px ${RIM.cy}px`; net.style.transformBox = 'view-box';

  // posició del cèrcol a la pantalla
  const rimX = left + RIM.cx * s, rimY = hy + RIM.cy * s;
  const ballD = RIM.rx * 2 * s * 0.78;
  ball.style.width = ball.style.height = `${ballD}px`;
  // sortida: mans de l'ós
  const side = hx < W / 2 ? 1 : -1;
  const x0 = W / 2 + side * W * 0.07, y0 = H * 0.66;
  const g = H * 1.45;                                   // gravetat (px/s²)
  const apex = rimY - H * (0.12 + r() * 0.05);         // altura màxima per sobre del cèrcol
  const vy = -Math.sqrt(2 * g * (y0 - apex));
  const tRim = (-vy + Math.sqrt(vy * vy - 2 * g * (y0 - rimY))) / g;
  const vx = (rimX - x0) / tRim;
  const tEnd = tRim + 0.42;
  const frames = [], N = 40;
  const spin = (side > 0 ? -1 : 1) * 540;
  for (let i = 0; i <= N; i++) {
    const t = (tEnd * i) / N;
    let x = x0 + vx * t, y = y0 + vy * t + 0.5 * g * t * t;
    if (t > tRim) x = rimX + (x - rimX) * 0.15;       // dins la xarxa cau gairebé recta
    const depth = 1.25 - 0.35 * Math.min(1, t / tRim); // s'allunya: es fa una mica més petita
    frames.push({ transform: `translate(${(x - ballD / 2).toFixed(1)}px, ${(y - ballD / 2).toFixed(1)}px) rotate(${(spin * t / tEnd).toFixed(0)}deg) scale(${depth.toFixed(3)})`, offset: i / N });
  }
  const showIn = [{ opacity: 0, transform: 'translateY(-30%) scale(.85)' }, { opacity: 1, transform: 'none' }];
  back.animate(showIn, { delay: t0 - 250, duration: 320, fill: 'both', easing: 'cubic-bezier(.2,1.3,.4,1)' });
  front.animate(showIn, { delay: t0 - 250, duration: 320, fill: 'both', easing: 'cubic-bezier(.2,1.3,.4,1)' });
  ball.animate(frames, { delay: t0 + 300, duration: tEnd * 1000, fill: 'both', easing: 'linear' });
  ball.animate([{ opacity: 0 }, { opacity: 1, offset: .05 }, { opacity: 1, offset: .85 }, { opacity: 0 }], { delay: t0 + 300, duration: tEnd * 1000 + 150, fill: 'both' });
  const swishAt = t0 + 300 + tRim * 1000;
  net.animate([{ transform: 'scaleY(1) skewX(0)' }, { transform: 'scaleY(1.28) skewX(4deg)', offset: .3 }, { transform: 'scaleY(.92) skewX(-3deg)', offset: .6 }, { transform: 'scaleY(1.05)', offset: .8 }, { transform: 'scaleY(1) skewX(0)' }], { delay: swishAt, duration: 650, easing: 'ease-out' });
  const sw = document.createElement('div'); sw.className = 'mprop swish2'; sw.textContent = 'SWISH!';
  Object.assign(sw.style, { left: `${rimX + side * hw * 0.75}px`, top: `${rimY}px` }); stage.appendChild(sw);
  sw.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.4) rotate(-10deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.15) rotate(4deg)', offset: .35 }, { opacity: 0, transform: 'translate(-50%,-90%) scale(1)' }], { delay: swishAt, duration: 900, fill: 'both' });
  const hide = [{ opacity: 1 }, { opacity: 0 }];
  [back, front].forEach((e) => e.animate(hide, { delay: swishAt + 900, duration: 350, fill: 'forwards' }));
}

function addProp(stage, prop, { event, r, D, dur, xmas }) {
  const mk = (cls, html, style = {}) => { const e = document.createElement('div'); e.className = `mprop ${cls}`; e.innerHTML = html; Object.assign(e.style, style); stage.appendChild(e); return e; };
  const t0 = D.delay;
  if (prop === 'ball') {
    stage.classList.add('text-low');
    shotProp(stage, t0, r);
  } else if (prop === 'snow') {
    const right = r() < 0.5;
    const sb = mk('snowball', '');
    sb.animate([
      { left: '50%', bottom: '40%', transform: 'translate(-50%,0) scale(.6)' },
      { left: right ? '72%' : '28%', bottom: '88%', transform: 'translate(-50%,0) scale(1)', offset: .5 },
      { left: right ? '88%' : '12%', bottom: '62%', transform: 'translate(-50%,0) scale(1.1)' },
    ], { delay: t0 + 100, duration: 800, fill: 'both', easing: 'ease-out' });
    sb.animate([{ opacity: 1 }, { opacity: 0 }], { delay: t0 + 900, duration: 50, fill: 'forwards' });
    const splat = mk('splat', '❄️❄️❄️', { left: right ? '88%' : '12%' });
    splat.animate([{ opacity: 0, transform: 'translate(-50%,0) scale(.3)' }, { opacity: 1, transform: 'translate(-50%,0) scale(1.4)' }, { opacity: 0, transform: 'translate(-50%,20%) scale(1.6)' }], { delay: t0 + 900, duration: 900, fill: 'both' });
  } else if (prop === 'three') {
    const big = mk('bignum', '3');
    big.animate([{ transform: 'translate(-50%,-50%) scale(0) rotate(-30deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.3) rotate(8deg)', opacity: 1, offset: .4 }, { transform: 'translate(-50%,-50%) scale(1) rotate(0)', opacity: .95, offset: .8 }, { transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0 }], { delay: t0, duration: 1500, fill: 'both' });
    burst(stage, ['⭐', '✨', '3️⃣'], 10, t0 + 300, r);
  } else if (prop === 'plus') {
    const pl = mk('plusnum', event === 'ft' ? '+1' : event === 'three' ? '+3' : '+2');
    pl.animate([{ transform: 'translate(-50%,0) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-60%) scale(1.2)', opacity: 1, offset: .3 }, { transform: 'translate(-50%,-160%) scale(1)', opacity: 0 }], { delay: t0, duration: 1400, fill: 'both', easing: 'ease-out' });
  } else if (prop === 'stars') {
    burst(stage, xmas ? ['⭐', '✨', '❄️', '🎄'] : ['⭐', '✨', '💫'], 12, t0 + 100, r);
  } else if (prop === 'hearts') {
    burst(stage, ['💚', '💙', '💚', '🤍'], 10, t0 + 100, r, true);
  } else if (prop === 'fire') {
    burst(stage, ['🔥', '🔥', '💥'], 14, t0, r);
    burst(stage, ['🔥', '⭐'], 10, t0 + 900, r);
  } else if (prop === 'fireworks') {
    const colors = xmas ? ['#D62C3A', '#83BB26', '#F5C542', '#FFFFFF'] : ['#83BB26', '#A6D84B', '#5076BB', '#FFFFFF', '#F5C542'];
    if (window.confetti) {
      [[.2, .35], [.8, .3], [.5, .2]].forEach(([x, y], i) => setTimeout(() => window.confetti({ particleCount: 60, spread: 360, startVelocity: 28, gravity: .8, ticks: 120, origin: { x, y }, colors, scalar: .9 }), t0 + i * 350));
    } else burst(stage, ['🎆', '🎇', '✨'], 12, t0, r);
  } else if (prop === 'sweat') {
    for (let i = 0; i < 5; i++) {
      const d = mk('drop', '💧', { left: `${44 + r() * 16}%`, bottom: `${60 + r() * 12}%` });
      d.animate([{ opacity: 0, transform: 'translate(-50%,0) scale(.5)' }, { opacity: 1, transform: 'translate(-50%,40%) scale(1)', offset: .3 }, { opacity: 0, transform: 'translate(-50%,220%) scale(.9)' }], { delay: t0 + i * 380, duration: 900, fill: 'both', easing: 'ease-in' });
    }
    const em = mk('emoji-pop', pick(r, ['😬', '😰', '🙈', '😱']), { left: '66%', bottom: '70%' });
    em.animate([{ opacity: 0, transform: 'translate(-50%,0) scale(0)' }, { opacity: 1, transform: 'translate(-50%,0) scale(1.2)', offset: .3 }, { opacity: 1, transform: 'translate(-50%,0) scale(1) rotate(8deg)', offset: .8 }, { opacity: 0, transform: 'translate(-50%,0) scale(.8)' }], { delay: t0, duration: dur - t0 - 400, fill: 'both' });
  }
}

function burst(stage, chars, n, delay, r, floaty = false) {
  for (let i = 0; i < n; i++) {
    const e = document.createElement('div');
    e.className = 'mprop spark';
    e.textContent = chars[i % chars.length];
    stage.appendChild(e);
    const a = (Math.PI * 2 * i) / n + r() * 0.5;
    const dist = 22 + r() * 22;
    const x = Math.cos(a) * dist, y = Math.sin(a) * dist * 0.8 - (floaty ? 20 : 0);
    e.style.fontSize = `${1.4 + r() * 1.6}rem`;
    e.animate([
      { transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 },
      { transform: `translate(calc(-50% + ${x * 0.6}vmin), calc(-50% + ${y * 0.6}vmin)) scale(1.1)`, opacity: 1, offset: .35 },
      { transform: `translate(calc(-50% + ${x}vmin), calc(-50% + ${y + (floaty ? -20 : 12)}vmin)) scale(.7) rotate(${(r() - .5) * 90}deg)`, opacity: 0 },
    ], { delay: delay + i * 30, duration: 1300 + r() * 400, fill: 'both', easing: 'cubic-bezier(.2,.8,.3,1)' });
  }
}

/* ============================================================
   Detecció d'esdeveniments a partir dels canvis de marcador
   ============================================================ */
export function createDetector() {
  const runs = [];           // [{side:'us'|'them', pts}]
  let lastNervous = 0;
  let rivalFired = 0;        // per no repetir la ratxa rival a cada cistella

  function consecutive(side) {
    let c = 0, p = 0;
    for (let i = runs.length - 1; i >= 0 && runs[i].side === side; i--) { c++; p += runs[i].pts; }
    return { c, p };
  }
  const tight = (m) => m.current_period >= m.num_periods && Math.abs(m.score_us - m.score_them) <= 3;

  return {
    reset() { runs.length = 0; rivalFired = 0; },
    /* Retorna l'esdeveniment a animar (o null) */
    onChange(prev, m) {
      const dUs = m.score_us - prev.score_us;
      const dThem = m.score_them - prev.score_them;
      // Correccions (−1): treure de l'historial i no animar
      if (dUs < 0 || dThem < 0) {
        const side = dUs < 0 ? 'us' : 'them';
        for (let i = runs.length - 1; i >= 0; i--) if (runs[i].side === side) { runs.splice(i, 1); break; }
        return null;
      }
      if (dUs > 0) {
        runs.push({ side: 'us', pts: dUs });
        rivalFired = 0;
        const before = prev.score_us - prev.score_them;
        const after = m.score_us - m.score_them;
        const { c, p } = consecutive('us');
        if (c >= 3 || p >= 6) return 'streak';
        if (before < 0 && after > 0) return 'comeback';
        if (before <= 0 && after > 0) return 'lead';
        if (before < 0 && after === 0) return 'tie';
        return dUs >= 3 ? 'three' : dUs === 2 ? 'two' : 'ft';
      }
      if (dThem > 0) {
        runs.push({ side: 'them', pts: dThem });
        const { c, p } = consecutive('them');
        if ((c >= 3 || p >= 6) && rivalFired < 2 && (c === 3 || c === 5 || (p >= 6 && p - dThem < 6))) { rivalFired++; return 'rivalStreak'; }
        if (tight(m) && Date.now() - lastNervous > 25000) { lastNervous = Date.now(); return 'nervous'; }
      }
      return null;
    },
    /* Moments de tensió sense cistella: últims 2 minuts del darrer quart i partit ajustat */
    onTick(m, msLeft) {
      if (m.status !== 'live' || !m.clock_running || !tight(m) || msLeft > 120000 || msLeft <= 0) return null;
      if (Date.now() - lastNervous < 45000) return null;
      lastNervous = Date.now();
      return 'nervous';
    },
  };
}

export const EVENT_NAMES = {
  ft: 'Tir lliure (+1)', two: 'Cistella (+2)', three: 'Triple (+3)', streak: 'Ratxa', lead: 'Ens posem davant',
  comeback: 'Remuntada', tie: 'Empatem', rivalStreak: 'Ratxa del rival', nervous: 'Final ajustat (nervis)',
};
