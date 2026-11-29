/* ============================================================
   BALMES CRUSH — "match-3" amb les samarretes i dorsals de l'equip
   - 3 iguals en línia peten (surt el nom de la jugadora)
   - 4 en línia → Pilota de foc (fila/columna) · L/T → Esmaixada (3×3)
   - 5 en línia → Triple (esborra totes les samarretes d'una jugadora)
   - Rellotge: comença a 1:00, combos i especials sumen segons,
     i cada cop corre una mica més de pressa.
   ============================================================ */
import { sb, teamSlug, loadTeam, esc, toast } from './common.js?v=18';
import { applyXmas } from './xmas.js?v=18';

applyXmas({ garland: false });
const $ = (id) => document.getElementById(id);
const GAME = 'crush';
const KEY = `mb_player_${teamSlug}`;
const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } },
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} },
  del() { try { localStorage.removeItem(KEY); } catch (e) {} },
};
const buzz = (p) => { try { navigator.vibrate?.(p); } catch (e) {} };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (n) => Math.floor(Math.random() * n);
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

let team = null, roster = [], player = store.get();

/* ============================================================
   SO — sintetitzat amb Web Audio (no cal descarregar res)
   ============================================================ */
const SND = {
  ctx: null, master: null, on: localStorage.getItem('mb_crush_sound') !== 'off',
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.55;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp); comp.connect(this.ctx.destination);
    } catch (e) { this.ctx = null; }
  },
  ok() { return this.on && this.ctx && this.ctx.state === 'running'; },
  tone(freq, dur, { type = 'sine', vol = 0.3, at = 0, slide = 0, attack = 0.005 } = {}) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  },
  noise(dur, { vol = 0.3, at = 0, from = 4000, to = 300, q = 0.8 } = {}) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime + at, len = Math.ceil(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(t); src.stop(t + dur + 0.05);
  },
  // escala pentatònica: com més combo, més agut
  pop(level = 1, n = 3) {
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
    const f = 440 * Math.pow(2, scale[Math.min(scale.length - 1, level + n - 3)] / 12);
    this.tone(f, 0.16, { type: 'triangle', vol: 0.32 });
    this.tone(f * 2, 0.1, { type: 'sine', vol: 0.12, at: 0.02 });
    this.noise(0.06, { vol: 0.12, from: 6000, to: 2000 });
  },
  swap() { this.tone(520, 0.08, { type: 'sine', vol: 0.12, slide: 1.5 }); },
  nope() { this.tone(220, 0.09, { type: 'square', vol: 0.06 }); this.tone(180, 0.12, { type: 'square', vol: 0.06, at: 0.09 }); },
  land() { this.tone(140, 0.06, { type: 'sine', vol: 0.08, slide: 0.6 }); },
  whoosh() { this.noise(0.45, { vol: 0.35, from: 300, to: 5000, q: 1.5 }); this.tone(300, 0.4, { type: 'sawtooth', vol: 0.05, slide: 3 }); },
  boom() {
    this.tone(120, 0.5, { type: 'sine', vol: 0.6, slide: 0.3 });
    this.noise(0.5, { vol: 0.5, from: 1800, to: 80, q: 0.5 });
  },
  triple() {
    [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => this.tone(523 * Math.pow(2, s / 12), 0.25, { type: 'triangle', vol: 0.22, at: i * 0.05 }));
    this.noise(0.8, { vol: 0.15, from: 8000, to: 3000, q: 2 });
  },
  create() { [0, 7, 12].forEach((s, i) => this.tone(660 * Math.pow(2, s / 12), 0.18, { type: 'sine', vol: 0.18, at: i * 0.06 })); },
  combo(k) {
    const base = 392 * Math.pow(2, Math.min(k, 7) / 12);
    [0, 4, 7, 12].forEach((s, i) => this.tone(base * Math.pow(2, s / 12), 0.22, { type: 'square', vol: 0.07, at: i * 0.07 }));
    this.tone(base * 2, 0.5, { type: 'triangle', vol: 0.18, at: 0.28 });
  },
  time() { this.tone(988, 0.08, { type: 'sine', vol: 0.18 }); this.tone(1319, 0.14, { type: 'sine', vol: 0.18, at: 0.08 }); },
  tick() { this.tone(1500, 0.04, { type: 'square', vol: 0.05 }); },
  buzzer() { this.tone(160, 0.9, { type: 'sawtooth', vol: 0.25 }); this.tone(164, 0.9, { type: 'square', vol: 0.12 }); },
  fanfare() {
    const n = [[523, 0], [659, 0.15], [784, 0.3], [1047, 0.45], [784, 0.65], [1047, 0.8]];
    n.forEach(([f, at]) => { this.tone(f, 0.3, { type: 'square', vol: 0.08, at }); this.tone(f, 0.35, { type: 'triangle', vol: 0.2, at }); });
  },
};
function paintSound() { $('soundBtn').textContent = SND.on ? '🔊' : '🔇'; }

/* ============================================================
   TAULER
   ============================================================ */
const N = 8;
const COLORS = [
  { fill: '#E5484D', dark: '#8E1C22' },
  { fill: '#2F6FED', dark: '#14398C' },
  { fill: '#F5B82E', dark: '#9A6A06' },
  { fill: '#3BB54A', dark: '#17672A' },
  { fill: '#9B5DE5', dark: '#55268F' },
  { fill: '#FF7A1A', dark: '#A3430A' },
];
let TYPES = [];          // [{name, number, ...COLOR}] — 6 jugadores per partida
let g = [];              // g[r][c] = tile
let busy = false, sel = null, lastSwap = [];

const G = { gen: 0, phase: 'idle', score: 0, moves: 0, time: 60000, t0: 0, tLast: 0, bestCombo: 0, specials: 0, ending: false, lastTickSec: 99, speedStep: 0 };

function jerseySVG(t) {
  const n = String(t.number);
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <path d="M28,7 L40,3 Q50,13 60,3 L72,7 L96,23 L86,43 L77,38 L77,97 L23,97 L23,38 L14,43 L4,23 Z" fill="${t.fill}" stroke="${t.dark}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M40,3 Q50,13 60,3 L57,2 Q50,9 43,2 Z" fill="#fff" opacity=".9"/>
    <path d="M23,40 L28,40 L28,97 L23,97 Z M72,40 L77,40 L77,97 L72,97 Z" fill="#fff" opacity=".55"/>
    <path d="M30,12 Q36,40 30,70" stroke="#fff" stroke-width="5" opacity=".18" fill="none" stroke-linecap="round"/>
    <text x="50" y="${n.length > 1 ? 79 : 81}" text-anchor="middle" font-family="Bungee, Montserrat, Arial, sans-serif" font-weight="900" font-size="${n.length > 1 ? 37 : 46}" fill="#fff" stroke="${t.dark}" stroke-width="4" paint-order="stroke">${n}</text>
  </svg>`;
}
function starSVG() {
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="52" r="38" fill="#F28C28" stroke="#7A3B05" stroke-width="3"/>
    <path d="M12,52 H88 M50,14 V90 M22,24 Q50,52 22,80 M78,24 Q50,52 78,80" stroke="#7A3B05" stroke-width="3" fill="none"/>
    <circle cx="38" cy="38" r="9" fill="#fff" opacity=".35"/>
  </svg>`;
}

function makeTile(type, r, c, sp = null) {
  const t = { type, sp, r, c, el: document.createElement('div') };
  t.el.className = 'cr-tile';
  t.el._t = t;
  paintTile(t);
  $('tiles').appendChild(t.el);
  return t;
}
function paintTile(t) {
  t.el.className = 'cr-tile' + (t.sp ? ` sp-${t.sp}` : '');
  t.el.innerHTML = `<div class="cr-in">${t.sp === 'star' ? starSVG() : jerseySVG(TYPES[t.type])}</div>`;
}
function place(t, animate = true, ms = 200) {
  t.el.style.transition = animate ? `transform ${ms}ms cubic-bezier(.3,.1,.3,1.25)` : 'none';
  t.el.style.transform = `translate(${t.c * 100}%, ${t.r * 100}%)`;
}
const inside = (r, c) => r >= 0 && r < N && c >= 0 && c < N;
const key = (r, c) => r * N + c;

function randomType(r, c) {
  for (let k = 0; k < 20; k++) {
    const t = rnd(TYPES.length);
    if (c >= 2 && g[r][c - 1]?.type === t && g[r][c - 2]?.type === t) continue;
    if (r >= 2 && g[r - 1]?.[c]?.type === t && g[r - 2]?.[c]?.type === t) continue;
    return t;
  }
  return rnd(TYPES.length);
}
function buildBoard() {
  $('tiles').innerHTML = '';
  for (let tries = 0; tries < 50; tries++) {
    g = Array.from({ length: N }, () => Array(N).fill(null));
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) g[r][c] = { type: randomType(r, c), r, c };
    if (findMove()) break;
  }
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const t = makeTile(g[r][c].type, r, c); g[r][c] = t;
    t.el.style.transition = 'none';
    t.el.style.transform = `translate(${c * 100}%, ${(r - N - 1) * 100}%)`;
  }
  void $('tiles').offsetWidth;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const t = g[r][c];
    setTimeout(() => place(t, true, 380 + r * 25), (N - r) * 40 + c * 15);
  }
}

/* ---------- Detecció de jugades ---------- */
function findGroups() {
  const runs = [];
  for (let r = 0; r < N; r++) {
    let c = 0;
    while (c < N) {
      const t = g[r][c];
      if (!t || t.type < 0) { c++; continue; }
      let e = c + 1; while (e < N && g[r][e] && g[r][e].type === t.type) e++;
      if (e - c >= 3) runs.push({ dir: 'h', type: t.type, cells: Array.from({ length: e - c }, (_, i) => [r, c + i]) });
      c = e;
    }
  }
  for (let c = 0; c < N; c++) {
    let r = 0;
    while (r < N) {
      const t = g[r][c];
      if (!t || t.type < 0) { r++; continue; }
      let e = r + 1; while (e < N && g[e][c] && g[e][c].type === t.type) e++;
      if (e - r >= 3) runs.push({ dir: 'v', type: t.type, cells: Array.from({ length: e - r }, (_, i) => [r + i, c]) });
      r = e;
    }
  }
  // ajunta les línies que comparteixen cel·la (L, T, creus)
  const groups = [];
  const owner = new Map();
  for (const run of runs) {
    let grp = null;
    for (const [r, c] of run.cells) { const o = owner.get(key(r, c)); if (o && o.type === run.type) { grp = o; break; } }
    if (!grp) { grp = { type: run.type, runs: [], cells: new Map() }; groups.push(grp); }
    grp.runs.push(run);
    for (const [r, c] of run.cells) { grp.cells.set(key(r, c), [r, c]); owner.set(key(r, c), grp); }
  }
  for (const grp of groups) {
    const maxLen = Math.max(...grp.runs.map((x) => x.cells.length));
    const hasH = grp.runs.some((x) => x.dir === 'h'), hasV = grp.runs.some((x) => x.dir === 'v');
    grp.len = grp.cells.size;
    grp.make = maxLen >= 5 ? 'star' : (hasH && hasV) ? 'bomb' : maxLen === 4 ? (grp.runs[0].dir === 'h' ? 'row' : 'col') : null;
    // on neix l'especial: a la casella que has mogut, si n'és part
    let at = null;
    for (const s of lastSwap) if (grp.cells.has(key(s[0], s[1]))) at = s;
    if (!at) { const long = grp.runs.reduce((a, b) => (b.cells.length > a.cells.length ? b : a)); at = long.cells[Math.floor(long.cells.length / 2)]; }
    grp.at = at;
  }
  return groups;
}
function swapCells(a, b) {
  const ta = g[a[0]][a[1]], tb = g[b[0]][b[1]];
  g[a[0]][a[1]] = tb; g[b[0]][b[1]] = ta;
  if (tb) { tb.r = a[0]; tb.c = a[1]; }
  if (ta) { ta.r = b[0]; ta.c = b[1]; }
}
function findMove() {
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const r2 = r + dr, c2 = c + dc;
      if (!inside(r2, c2) || !g[r][c] || !g[r2][c2]) continue;
      if (g[r][c].sp === 'star' || g[r2][c2].sp === 'star') return [[r, c], [r2, c2]];
      if (g[r][c].sp && g[r2][c2].sp) return [[r, c], [r2, c2]];
      swapCells([r, c], [r2, c2]);
      const ok = hasLineAt(r, c) || hasLineAt(r2, c2);
      swapCells([r, c], [r2, c2]);
      if (ok) return [[r, c], [r2, c2]];
    }
  }
  return null;
}
function hasLineAt(r, c) {
  const t = g[r][c]; if (!t || t.type < 0) return false;
  const same = (rr, cc) => inside(rr, cc) && g[rr][cc] && g[rr][cc].type === t.type;
  let h = 1; for (let k = 1; same(r, c - k); k++) h++; for (let k = 1; same(r, c + k); k++) h++;
  let v = 1; for (let k = 1; same(r - k, c); k++) v++; for (let k = 1; same(r + k, c); k++) v++;
  return h >= 3 || v >= 3;
}

/* ============================================================
   EFECTES
   ============================================================ */
const fx = { cv: null, ctx: null, parts: [], raf: 0, W: 0, H: 0, dpr: 1 };
function fxResize() {
  const b = $('board').getBoundingClientRect();
  fx.cv = $('fx'); fx.ctx = fx.cv.getContext('2d'); fx.dpr = Math.min(2, devicePixelRatio || 1);
  fx.W = b.width; fx.H = b.height;
  fx.cv.width = b.width * fx.dpr; fx.cv.height = b.height * fx.dpr;
}
const cellPx = () => fx.W / N;
const cellCenter = (r, c) => [(c + 0.5) * cellPx(), (r + 0.5) * cellPx()];
function burst(r, c, color, n = 10, power = 1) {
  const [x, y] = cellCenter(r, c), s = cellPx();
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = (2 + Math.random() * 4) * power * s / 50;
    fx.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5 * power, life: 1, decay: 0.02 + Math.random() * 0.02, size: s * (0.06 + Math.random() * 0.08), color: Math.random() < 0.25 ? '#ffffff' : color, kind: Math.random() < 0.3 ? 'star' : 'sq', rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4 });
  }
  runFx();
}
function confetti(n = 120) {
  const cols = COLORS.map((c) => c.fill).concat(['#fff', '#A6D84B']);
  for (let i = 0; i < n; i++) {
    fx.parts.push({ x: Math.random() * fx.W, y: -20 - Math.random() * fx.H * 0.5, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, life: 1, decay: 0.006, size: cellPx() * (0.1 + Math.random() * 0.1), color: cols[rnd(cols.length)], kind: 'sq', rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, g: 0.05 });
  }
  runFx();
}
function runFx() {
  if (fx.raf) return;
  const step = () => {
    const c = fx.ctx; c.setTransform(fx.dpr, 0, 0, fx.dpr, 0, 0); c.clearRect(0, 0, fx.W, fx.H);
    fx.parts = fx.parts.filter((p) => p.life > 0);
    for (const p of fx.parts) {
      p.x += p.vx; p.y += p.vy; p.vy += p.g ?? 0.18; p.vx *= 0.985; p.rot += p.vr; p.life -= p.decay;
      c.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4)); c.fillStyle = p.color;
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
      if (p.kind === 'star') {
        c.beginPath();
        for (let i = 0; i < 5; i++) { const a = (i * 4 * Math.PI) / 5 - Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * p.size, Math.sin(a) * p.size); }
        c.closePath(); c.fill();
      } else c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      c.restore();
    }
    c.globalAlpha = 1;
    if (fx.parts.length) fx.raf = requestAnimationFrame(step); else { fx.raf = 0; c.clearRect(0, 0, fx.W, fx.H); }
  };
  fx.raf = requestAnimationFrame(step);
}
function shake(power = 1) {
  const p = 4 * power;
  $('board').animate([{ transform: 'translate(0,0)' }, { transform: `translate(${-p}px,${p * 0.6}px) rotate(-.4deg)` }, { transform: `translate(${p}px,${-p * 0.6}px) rotate(.4deg)` }, { transform: `translate(${-p * 0.6}px,${-p * 0.3}px)` }, { transform: 'translate(0,0)' }], { duration: 320, easing: 'ease-out' });
}
function flashBoard(color = '#fff') {
  const d = document.createElement('div'); d.className = 'cr-flash'; d.style.background = color; $('fxl').appendChild(d);
  d.animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: 380, easing: 'ease-out' }).finished.then(() => d.remove());
}
function beam(kind, r, c, color) {
  const d = document.createElement('div'); d.className = `cr-beam ${kind}`;
  d.style.setProperty('--col', color);
  if (kind === 'row') d.style.top = `${(r / N) * 100}%`; else d.style.left = `${(c / N) * 100}%`;
  $('fxl').appendChild(d);
  d.animate(kind === 'row'
    ? [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: 0.4 }, { transform: 'scaleX(1) scaleY(2.2)', opacity: 0 }]
    : [{ transform: 'scaleY(0)', opacity: 1 }, { transform: 'scaleY(1)', opacity: 1, offset: 0.4 }, { transform: 'scaleY(1) scaleX(2.2)', opacity: 0 }],
  { duration: 520, easing: 'ease-out' }).finished.then(() => d.remove());
}
function ring(r, c, size, color) {
  const d = document.createElement('div'); d.className = 'cr-ring';
  d.style.left = `${((c + 0.5) / N) * 100}%`; d.style.top = `${((r + 0.5) / N) * 100}%`;
  d.style.width = d.style.height = `${(size / N) * 100}%`; d.style.borderColor = color;
  $('fxl').appendChild(d);
  d.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.3,1)' }).finished.then(() => d.remove());
}
// Nom de la jugadora on peten les seves samarretes
function namePop(grp) {
  const T = TYPES[grp.type];
  let sr = 0, sc = 0; for (const [r, c] of grp.cells.values()) { sr += r; sc += c; }
  const r = sr / grp.cells.size, c = sc / grp.cells.size;
  const big = grp.len >= 4;
  const d = document.createElement('div');
  d.className = 'cr-name' + (big ? ' big' : '');
  d.style.setProperty('--col', T.fill); d.style.setProperty('--dark', T.dark);
  d.style.left = `${Math.min(80, Math.max(20, ((c + 0.5) / N) * 100))}%`; d.style.top = `${((r + 0.5) / N) * 100}%`;
  d.innerHTML = `${esc(T.name.toUpperCase())}${big ? ` <span>#${T.number}</span>` : ''}`;
  $('fxl').appendChild(d);
  d.animate([
    { transform: 'translate(-50%,-50%) scale(.3) rotate(-8deg)', opacity: 0 },
    { transform: 'translate(-50%,-80%) scale(1.15) rotate(-3deg)', opacity: 1, offset: 0.25 },
    { transform: 'translate(-50%,-110%) scale(1) rotate(-3deg)', opacity: 1, offset: 0.7 },
    { transform: 'translate(-50%,-170%) scale(.9) rotate(-3deg)', opacity: 0 },
  ], { duration: big ? 1300 : 950, easing: 'ease-out' }).finished.then(() => d.remove());
}
// Text gegant al centre
function bigText(html, cls = '', ms = 1200) {
  const d = document.createElement('div'); d.className = `cr-big ${cls}`; d.innerHTML = html; $('fxl').appendChild(d);
  d.animate([
    { transform: 'translate(-50%,-50%) scale(.2) rotate(-12deg)', opacity: 0 },
    { transform: 'translate(-50%,-50%) scale(1.25) rotate(-4deg)', opacity: 1, offset: 0.18 },
    { transform: 'translate(-50%,-50%) scale(1) rotate(-4deg)', opacity: 1, offset: 0.3 },
    { transform: 'translate(-50%,-50%) scale(1.05) rotate(-4deg)', opacity: 1, offset: 0.8 },
    { transform: 'translate(-50%,-60%) scale(1.4) rotate(-4deg)', opacity: 0 },
  ], { duration: ms, easing: 'ease-out' }).finished.then(() => d.remove());
}
function scorePop(pts, r, c) {
  const d = document.createElement('div'); d.className = 'cr-pts'; d.textContent = `+${pts}`;
  d.style.left = `${((c + 0.5) / N) * 100}%`; d.style.top = `${((r + 0.5) / N) * 100}%`;
  $('fxl').appendChild(d);
  d.animate([{ transform: 'translate(-50%,-20%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-60%) scale(1)', opacity: 1, offset: 0.3 }, { transform: 'translate(-50%,-140%) scale(.9)', opacity: 0 }], { duration: 900, easing: 'ease-out' }).finished.then(() => d.remove());
}

/* ============================================================
   RELLOTGE
   ============================================================ */
const rate = () => Math.min(2.5, 1 + (performance.now() - G.t0) / 300000); // +0,2x cada minut
function paintTime() {
  const t = Math.max(0, Math.ceil(G.time / 1000));
  $('hudTime').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  $('hudBar').style.transform = `scaleX(${Math.min(1, G.time / 60000)})`;
  $('hudTimeBox').classList.toggle('low', t <= 10);
  $('hudTimeBox').classList.add('run');
}
function addTime(sec, why) {
  if (sec <= 0 || G.phase !== 'play') return;
  G.time += sec * 1000; paintTime();
  const box = $('hudTimeBox'); box.dataset.plus = `+${sec}s`;
  box.classList.remove('plus'); void box.offsetWidth; box.classList.add('plus');
  SND.time();
}
setInterval(() => {
  const now = performance.now(), dt = now - (G.tLast || now); G.tLast = now;
  if (G.phase !== 'play' || document.hidden) return;
  G.time -= dt * rate(); paintTime();
  const s = Math.ceil(G.time / 1000);
  if (s <= 10 && s !== G.lastTickSec && s > 0) { G.lastTickSec = s; SND.tick(); }
  const step = Math.floor((now - G.t0) / 60000);
  if (step > G.speedStep) { G.speedStep = step; hudMsg(`⚡ El rellotge s'accelera! <small>x${rate().toFixed(1)}</small>`); }
  if (G.time <= 0) { G.time = 0; paintTime(); G.ending = true; if (!busy) finish(); }
}, 100);
function hudMsg(html) { $('hudMsg').innerHTML = html; }
function paintScore() { $('hudScore').textContent = G.score.toLocaleString('ca-ES'); }

/* ============================================================
   JUGADA: intercanvi → explosions → caiguda → combos
   ============================================================ */
async function trySwap(a, b) {
  if (busy || G.phase !== 'play' || G.ending) return;
  const ta = g[a[0]][a[1]], tb = g[b[0]][b[1]];
  if (!ta || !tb) return;
  busy = true; clearHint(); setSel(null);
  const gen = G.gen;
  SND.swap();
  swapCells(a, b); place(ta, true, 170); place(tb, true, 170);
  await sleep(180); if (gen !== G.gen) return;
  lastSwap = [a, b];

  let first = null; // conjunt inicial a esborrar per jugades especials
  const star = ta.sp === 'star' ? ta : tb.sp === 'star' ? tb : null;
  if (star) {
    const other = star === ta ? tb : ta;
    first = starBlast(star, other);
  } else if (ta.sp && tb.sp) {
    first = comboSpecials(ta, tb);
  } else if (!findGroups().length) {
    SND.nope(); buzz(20);
    swapCells(a, b); place(ta, true, 170); place(tb, true, 170);
    ta.el.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.6) saturate(.3)' }, { filter: 'brightness(1)' }], { duration: 300 });
    await sleep(190);
    busy = false; armHint();
    if (G.ending) finish();
    return;
  }
  G.moves++;
  await resolve(first, gen);
  if (gen !== G.gen) return;
  busy = false;
  if (G.ending) return finish();
  if (!findMove()) await reshuffle();
  armHint();
}

// El Triple: esborra totes les samarretes d'una jugadora
function starBlast(star, other) {
  const set = new Map([[key(star.r, star.c), star]]);
  if (other.sp === 'star') {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (g[r][c]) set.set(key(r, c), g[r][c]);
    bigText('SUPER TRIPLE!<br><small>🏀🏀 Tot el tauler!</small>', 'gold', 1600);
    addTime(6);
  } else {
    const T = TYPES[other.type];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const t = g[r][c];
      if (t && t.type === other.type) {
        if (other.sp && other.sp !== 'star' && !t.sp) { t.sp = other.sp === 'bomb' ? 'bomb' : (Math.random() < 0.5 ? 'row' : 'col'); paintTile(t); }
        set.set(key(r, c), t);
      }
    }
    bigText(`TRIPLE DE<br><b style="color:${T.fill}">${esc(T.name.toUpperCase())}!</b> <small>#${T.number}</small>`, 'gold', 1600);
    addTime(3);
  }
  SND.triple(); flashBoard('#FFE27A'); shake(1.6); buzz([30, 40, 60]);
  ring(star.r, star.c, N * 2.2, '#FFD34D');
  star.triggered = true;
  return set;
}
// Dos especials junts → explosió combinada
function comboSpecials(a, b) {
  const set = new Map(); const add = (r, c) => { if (inside(r, c) && g[r][c]) set.set(key(r, c), g[r][c]); };
  const { r, c } = b;
  const kinds = [a.sp, b.sp].sort().join('+');
  a.triggered = b.triggered = true;
  set.set(key(a.r, a.c), a); set.set(key(b.r, b.c), b);
  if (kinds === 'bomb+bomb') {
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) add(r + dr, c + dc);
    ring(r, c, 6, '#FF5A3C'); bigText('DOBLE ESMAIXADA!', 'fire'); SND.boom(); setTimeout(() => SND.boom(), 120); shake(2.2); addTime(4);
  } else if (kinds.includes('bomb')) {
    for (let k = -1; k <= 1; k++) for (let i = 0; i < N; i++) { add(r + k, i); add(i, c + k); }
    for (let k = -1; k <= 1; k++) { beam('row', r + k, c, '#FF7A1A'); beam('col', r, c + k, '#FF7A1A'); }
    bigText('MATE DE FOC!', 'fire'); SND.whoosh(); SND.boom(); shake(2); addTime(4);
  } else {
    for (let i = 0; i < N; i++) { add(r, i); add(i, c); }
    beam('row', r, c, '#FFB347'); beam('col', r, c, '#FFB347');
    bigText('CREUAMENT!', 'fire'); SND.whoosh(); shake(1.4); addTime(3);
  }
  flashBoard('#FFB347'); buzz([30, 40, 30]);
  return set;
}
// Expandeix: les especials que hi ha dins del que peta també exploten
function expand(set) {
  const queue = [...set.values()].filter((t) => t.sp && !t.triggered);
  while (queue.length) {
    const t = queue.shift(); if (t.triggered) continue; t.triggered = true;
    const add = (r, c) => { if (inside(r, c) && g[r][c] && !set.has(key(r, c))) { set.set(key(r, c), g[r][c]); if (g[r][c].sp && !g[r][c].triggered) queue.push(g[r][c]); } };
    const col = t.type >= 0 ? TYPES[t.type].fill : '#FFD34D';
    if (t.sp === 'row') { for (let i = 0; i < N; i++) add(t.r, i); beam('row', t.r, t.c, col); SND.whoosh(); shake(1); addTime(1); }
    else if (t.sp === 'col') { for (let i = 0; i < N; i++) add(i, t.c); beam('col', t.r, t.c, col); SND.whoosh(); shake(1); addTime(1); }
    else if (t.sp === 'bomb') { for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) add(t.r + dr, t.c + dc); ring(t.r, t.c, 3.6, col); SND.boom(); shake(1.6); flashBoard(col); addTime(2); }
    else if (t.sp === 'star') {
      const counts = new Map(); for (const row of g) for (const x of row) if (x && x.type >= 0) counts.set(x.type, (counts.get(x.type) || 0) + 1);
      const ty = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (g[r][c]?.type === ty) add(r, c);
      SND.triple(); ring(t.r, t.c, N * 2, '#FFD34D'); addTime(3);
    }
    G.specials++;
  }
  return set;
}

async function resolve(first, gen) {
  let combo = 0;
  while (true) {
    let set, groups = [];
    if (first) { set = first; first = null; }
    else {
      groups = findGroups();
      if (!groups.length) break;
      set = new Map();
      for (const grp of groups) for (const [r, c] of grp.cells.values()) set.set(key(r, c), g[r][c]);
    }
    combo++;
    G.bestCombo = Math.max(G.bestCombo, combo);
    expand(set);

    // especials que neixen d'aquesta jugada
    const births = [];
    for (const grp of groups) {
      namePop(grp);
      if (grp.make) {
        births.push({ r: grp.at[0], c: grp.at[1], type: grp.make === 'star' ? -1 : grp.type, sp: grp.make });
        const label = { row: '🔥 PILOTA DE FOC!', col: '🔥 PILOTA DE FOC!', bomb: '💥 ESMAIXADA!', star: '🏀 TRIPLE!' }[grp.make];
        if (combo === 1) bigText(label, grp.make === 'star' ? 'gold' : 'fire', 1000);
        addTime(grp.make === 'star' ? 2 : 1);
      }
    }

    // punts: 10 per samarreta × multiplicador del combo
    const mult = Math.min(combo, 6);
    let pts = set.size * 10 * mult;
    for (const grp of groups) pts += grp.len >= 5 ? 100 : grp.len === 4 ? 40 : 0;
    G.score += pts; paintScore();
    let pr = 0, pc = 0; for (const t of set.values()) { pr += t.r; pc += t.c; }
    scorePop(pts, pr / set.size, pc / set.size);

    // so i explosions
    SND.pop(combo, Math.min(6, set.size));
    if (set.size >= 5) buzz(25);
    for (const t of set.values()) {
      const col = t.type >= 0 ? TYPES[t.type].fill : '#FFD34D';
      burst(t.r, t.c, col, set.size > 20 ? 5 : 10, t.sp ? 1.5 : 1);
      t.el.classList.add('pop');
    }
    if (combo >= 2) {
      const txt = combo === 2 ? 'COMBO x2!' : combo === 3 ? 'COMBO x3! 🔥' : combo === 4 ? 'QUIN PARCIAL!' : combo === 5 ? 'ALLEY-OOP!' : 'IMPARABLES! 🏆';
      bigText(`${txt}<small>+${combo - 1}s</small>`, combo >= 4 ? 'gold' : '', 1100);
      SND.combo(combo); addTime(combo - 1);
      if (combo >= 4) confetti(60);
    }
    await sleep(230); if (gen !== G.gen) return;

    // treu les que han petat
    for (const t of set.values()) { if (g[t.r][t.c] === t) g[t.r][t.c] = null; t.el.remove(); }
    for (const b of births) {
      const t = makeTile(b.type, b.r, b.c, b.sp); g[b.r][b.c] = t; place(t, false);
      t.el.animate([{ transform: `translate(${b.c * 100}%, ${b.r * 100}%) scale(.2) rotate(-90deg)` }, { transform: `translate(${b.c * 100}%, ${b.r * 100}%) scale(1.35)`, offset: 0.6 }, { transform: `translate(${b.c * 100}%, ${b.r * 100}%) scale(1)` }], { duration: 420, easing: 'ease-out' });
      SND.create(); G.specials++;
    }
    await gravity();
    if (gen !== G.gen) return;
    lastSwap = [];
  }
  if (combo >= 3) hudMsg(['🔥 Quina ratxa!', '💪 Molt bé, Balmes!', '⭐ Crack!', '🏀 A per més!'][rnd(4)]);
}

async function gravity() {
  let maxFall = 0;
  for (let c = 0; c < N; c++) {
    let w = N - 1;
    for (let r = N - 1; r >= 0; r--) {
      const t = g[r][c];
      if (t) { if (r !== w) { g[w][c] = t; g[r][c] = null; maxFall = Math.max(maxFall, w - r); t.r = w; place(t, true, 160 + (w - r) * 45); } w--; }
    }
    for (let r = w, k = 1; r >= 0; r--, k++) {
      const t = makeTile(rnd(TYPES.length), r, c);
      g[r][c] = t;
      t.el.style.transition = 'none';
      t.el.style.transform = `translate(${c * 100}%, ${(r - (w + 1)) * 100}%)`;
      maxFall = Math.max(maxFall, w + 1);
    }
  }
  void $('tiles').offsetWidth;
  for (const row of g) for (const t of row) if (t && t.el.style.transition === 'none') place(t, true, 160 + (N - t.r) * 30);
  await sleep(160 + maxFall * 45 + 60);
  SND.land();
}

async function reshuffle() {
  hudMsg('🔀 No hi ha jugades… barregem!');
  bigText('BARREGEM!', '', 900);
  const tiles = g.flat().filter((t) => t && !t.sp);
  for (let k = 0; k < 40; k++) {
    const types = shuffle(tiles.map((t) => t.type));
    tiles.forEach((t, i) => { t.type = types[i]; });
    if (!findGroups().length && findMove()) break;
  }
  tiles.forEach((t) => { paintTile(t); t.el.animate([{ transform: `translate(${t.c * 100}%, ${t.r * 100}%) scale(1)` }, { transform: `translate(${t.c * 100}%, ${t.r * 100}%) scale(0) rotate(180deg)`, offset: 0.5 }, { transform: `translate(${t.c * 100}%, ${t.r * 100}%) scale(1)` }], { duration: 600 }); });
  await sleep(620);
}

/* ---------- Pista ---------- */
let hintT = 0;
function clearHint() { clearTimeout(hintT); document.querySelectorAll('.cr-tile.hint').forEach((e) => e.classList.remove('hint')); }
function armHint() {
  clearHint();
  hintT = setTimeout(() => { const m = findMove(); if (m && G.phase === 'play' && !busy) m.forEach(([r, c]) => g[r][c]?.el.classList.add('hint')); }, 6000);
}

/* ---------- Tocs i lliscades ---------- */
let drag = null;
function setSel(t) { document.querySelectorAll('.cr-tile.sel').forEach((e) => e.classList.remove('sel')); sel = t; if (t) t.el.classList.add('sel'); }
function tileAt(e) { const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.cr-tile'); return el?._t || null; }
$('board').addEventListener('pointerdown', (e) => {
  SND.init();
  const t = tileAt(e); if (!t || busy) return;
  e.preventDefault();
  drag = { t, x: e.clientX, y: e.clientY, done: false };
  try { $('board').setPointerCapture(e.pointerId); } catch (_) {}
});
$('board').addEventListener('pointermove', (e) => {
  if (!drag || drag.done) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y, th = $('board').clientWidth / N * 0.3;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < th) return;
  drag.done = true;
  const [dr, dc] = Math.abs(dx) > Math.abs(dy) ? [0, Math.sign(dx)] : [Math.sign(dy), 0];
  const a = [drag.t.r, drag.t.c], b = [drag.t.r + dr, drag.t.c + dc];
  if (inside(b[0], b[1])) trySwap(a, b);
});
$('board').addEventListener('pointerup', () => {
  if (!drag) return;
  const t = drag.t, moved = drag.done; drag = null;
  if (moved || busy) return;
  if (sel && sel !== t && Math.abs(sel.r - t.r) + Math.abs(sel.c - t.c) === 1) trySwap([sel.r, sel.c], [t.r, t.c]);
  else setSel(sel === t ? null : t);
});
$('board').addEventListener('pointercancel', () => { drag = null; });

/* ============================================================
   PARTIDA
   ============================================================ */
function show(id) { ['intro', 'game', 'over'].forEach((v) => $(v).classList.toggle('hidden', v !== id)); document.body.classList.toggle('playing', id === 'game'); }
function pickTypes() {
  const pool = shuffle(roster.filter((p) => p.number != null).slice()).slice(0, COLORS.length);
  TYPES = pool.map((p, i) => ({ name: p.name, number: p.number, ...COLORS[i] }));
  $('legend').innerHTML = TYPES.map((t) => `<span class="cr-chip" style="--col:${t.fill};--dark:${t.dark}"><b>${t.number}</b>${esc(t.name)}</span>`).join('');
}
async function startGame() {
  SND.init();
  if (roster.filter((p) => p.number != null).length < COLORS.length) { toast('Falten jugadores a la plantilla'); return; }
  if (!player && !(await register())) return;
  G.gen++;
  Object.assign(G, { phase: 'ready', score: 0, moves: 0, time: 60000, bestCombo: 0, specials: 0, ending: false, lastTickSec: 99, speedStep: 0 });
  busy = true; sel = null; lastSwap = [];
  show('game'); paintScore();
  pickTypes();
  await new Promise((r) => requestAnimationFrame(r));
  fxResize();
  buildBoard();
  hudMsg('Llisca una samarreta per fer <b>3 iguals</b>!');
  paintTime(); $('hudTimeBox').classList.remove('run');
  const gen = G.gen;
  await sleep(900); if (gen !== G.gen) return;
  bigText('A JUGAR!', 'gold', 900); SND.combo(2);
  G.phase = 'play'; G.t0 = performance.now(); G.tLast = 0;
  busy = false; armHint();
}
async function finish() {
  if (G.phase !== 'play') return;
  G.phase = 'over-anim'; busy = true; clearHint();
  const gen = G.gen;
  SND.buzzer(); buzz([100, 60, 200]);
  bigText('⏰ TEMPS!', 'fire', 1400);
  await sleep(1500); if (gen !== G.gen) return;
  G.phase = 'over';
  const dur = Math.round(performance.now() - G.t0);
  $('finalScore').textContent = G.score.toLocaleString('ca-ES');
  const mins = Math.floor(dur / 60000), secs = Math.round((dur % 60000) / 1000);
  $('finalInfo').innerHTML = `Has jugat <b>${mins ? `${mins} min ` : ''}${secs} s</b> · ${G.moves} jugades · combo màxim <b>x${G.bestCombo}</b> · ${G.specials} especials`;
  show('over');
  SND.fanfare();
  if (!player || G.score <= 0) return;
  try {
    const { error } = await sb.rpc('game_submit', { p_player: player.id, p_token: player.token, p_game: GAME, p_score: G.score, p_rounds: G.moves, p_duration_ms: dur });
    if (error) throw error;
    const { data } = await sb.rpc('game_leaderboard', { p_team_slug: teamSlug, p_game: GAME, p_period: 'all', p_limit: 100 });
    const me = (data || []).find((r) => r.player_id === player.id);
    if (me) $('finalInfo').innerHTML += `<br>${me.pos === 1 ? '👑 Ets el <b>número 1</b> del rànquing!' : `Vas <b>${me.pos}è</b> al rànquing total (el teu rècord: ${me.score.toLocaleString('ca-ES')})`}`;
  } catch (e) {
    if (/Jugador no vàlid/.test(e.message || '')) { store.del(); player = null; }
    toast('No s\'ha pogut guardar la puntuació');
  }
}

/* ---------- Jugador (sobrenom, compartit amb els altres jocs) ---------- */
function paintWho() {
  const w = $('who');
  if (player) {
    w.innerHTML = `<div class="gp-me">Jugues com a <b>${esc(player.nickname)}</b> <button class="gp-link" id="changeMe">canviar</button></div>`;
    $('changeMe').onclick = () => { if (confirm('Vols jugar amb un altre sobrenom? Les puntuacions d\'aquest es queden al rànquing.')) { store.del(); player = null; paintWho(); } };
  } else {
    w.innerHTML = `<label class="field"><span>El teu sobrenom per al rànquing</span><input id="nick" class="input" maxlength="20" autocomplete="nickname"></label>
      <label class="field"><span>Família de… (opcional)</span><select id="fam" class="input"><option value="">—</option>${roster.map((p) => `<option>${esc(p.name)}</option>`).join('')}</select></label>`;
  }
}
async function register() {
  const nick = $('nick')?.value.trim();
  if (!nick || nick.length < 2) { toast('Escriu un sobrenom (mínim 2 lletres)'); $('nick')?.focus(); return false; }
  const { data, error } = await sb.rpc('game_register', { p_team_slug: teamSlug, p_nickname: nick, p_family: $('fam')?.value || null });
  if (error) { toast(error.message.replace(/^.*?: /, ''), 3500); return false; }
  player = data; store.set(player); paintWho();
  return true;
}

/* ---------- Rànquing ---------- */
async function loadRank(period, limit = 30) {
  const { data } = await sb.rpc('game_leaderboard', { p_team_slug: teamSlug, p_game: GAME, p_period: period, p_limit: limit });
  return data || [];
}
const medal = (p) => ({ 1: '🥇', 2: '🥈', 3: '🥉' }[p] || `<span class="gp-pos">${p}</span>`);
function rankRows(rows) {
  if (!rows.length) return '<p class="rx-hint">Encara no hi ha cap puntuació. Sigues el primer! 🏀</p>';
  return rows.map((r) => `<div class="gp-row ${player && r.player_id === player.id ? 'me' : ''}">
      <span class="gp-medal">${medal(r.pos)}</span>
      <span class="gp-nick">${esc(r.nickname)}${r.family ? `<small>família de ${esc(r.family)}</small>` : ''}</span>
      <span class="gp-sc">${r.score.toLocaleString('ca-ES')}<small>${r.rounds} jugades</small></span></div>`).join('');
}
async function openRank(period = 'all') {
  $('rank').classList.remove('hidden');
  document.querySelectorAll('#rankTabs button').forEach((b) => b.classList.toggle('on', b.dataset.p === period));
  $('rankList').innerHTML = '<p class="rx-hint">Carregant…</p>';
  $('rankList').innerHTML = rankRows(await loadRank(period));
}
$('rankTabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) openRank(b.dataset.p); });
$('rankClose').onclick = () => $('rank').classList.add('hidden');
$('rank').addEventListener('click', (e) => { if (e.target === $('rank')) $('rank').classList.add('hidden'); });
$('rankBtn').onclick = () => openRank();
$('overRankBtn').onclick = () => openRank();
$('playBtn').onclick = startGame;
$('againBtn').onclick = startGame;
$('soundBtn').onclick = () => { SND.on = !SND.on; localStorage.setItem('mb_crush_sound', SND.on ? 'on' : 'off'); SND.init(); paintSound(); if (SND.on) SND.create(); };
$('quitBtn').onclick = () => {
  if (G.phase !== 'play' && G.phase !== 'ready') return;
  if (!confirm('Vols sortir del joc? Aquesta partida no comptarà.')) return;
  G.gen++; G.phase = 'idle'; busy = false; clearHint();
  show('intro'); toast('Partida descartada');
};
let rT = 0;
addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { if (!$('game').classList.contains('hidden')) fxResize(); }, 120); });
document.addEventListener('visibilitychange', () => { G.tLast = performance.now(); });

(async function init() {
  paintSound();
  try {
    team = await loadTeam();
    const { data } = await sb.from('roster').select('name, number').eq('team_id', team.id).eq('active', true).order('number');
    roster = data || [];
    paintWho();
    $('miniRank').innerHTML = rankRows((await loadRank('all', 5)));
  } catch (e) { console.error(e); toast('Error de connexió'); }
})();
