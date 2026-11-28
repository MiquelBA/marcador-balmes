/* ============================================================
   PLANXA EL DORSAL! — Les samarretes han sortit de la rentadora i
   els dorsals termoadhesius s'han desenganxat: torna'ls a planxar!
   Surten 5 jugadores; toca el dorsal de cadascuna per ordre.
   Error → −2 s i equip nou. Equip complet → +3 s. Brodats = doble.
   ============================================================ */
import { sb, teamSlug, loadTeam, esc, toast } from './common.js?v=17';
import { applyXmas } from './xmas.js?v=17';

applyXmas({ garland: false });
const $ = (id) => document.getElementById(id);
const GAME = 'planxa';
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
   SO — sintetitzat amb Web Audio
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
// Sons propis de la planxa
SND.steam = function () { this.noise(0.32, { vol: 0.32, from: 7000, to: 2500, q: 0.7 }); this.tone(95, 0.12, { type: 'sine', vol: 0.5, slide: 0.5 }); };
SND.bad = function () { this.tone(200, 0.16, { type: 'sawtooth', vol: 0.18, slide: 0.6 }); this.tone(150, 0.25, { type: 'square', vol: 0.1, at: 0.1, slide: 0.7 }); };
SND.team = function (k) { [0, 4, 7, 12].forEach((s, i) => this.tone(523 * Math.pow(2, (s + Math.min(k, 7)) / 12), 0.2, { type: 'triangle', vol: 0.22, at: i * 0.06 })); };
SND.gold = function () { [0, 7, 12, 19, 24].forEach((s, i) => this.tone(784 * Math.pow(2, s / 12), 0.3, { type: 'sine', vol: 0.16, at: i * 0.05 })); };
function paintSound() { $('soundBtn').textContent = SND.on ? '🔊' : '🔇'; }

/* ============================================================
   EFECTES (partícules, textos grans)
   ============================================================ */
const fx = { cv: null, ctx: null, parts: [], raf: 0, W: 0, H: 0, dpr: 1 };
function fxResize() {
  const b = $('stage').getBoundingClientRect();
  fx.cv = $('fx'); fx.ctx = fx.cv.getContext('2d'); fx.dpr = Math.min(2, devicePixelRatio || 1);
  fx.W = b.width; fx.H = b.height; fx.cv.width = b.width * fx.dpr; fx.cv.height = b.height * fx.dpr;
}
function relPos(el) { const s = $('stage').getBoundingClientRect(), r = el.getBoundingClientRect(); return [r.left - s.left + r.width / 2, r.top - s.top + r.height / 2, r.width]; }
function steam(x, y, w) {
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 1 + Math.random() * 2.5;
    fx.parts.push({ x: x + (Math.random() - 0.5) * w * 0.6, y: y + w * 0.1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: 0.018 + Math.random() * 0.015, size: w * (0.08 + Math.random() * 0.1), grow: 1.025, color: 'rgba(255,255,255,.85)', kind: 'puff', g: -0.02 });
  }
  runFx();
}
function sparks(x, y, w, colors, n = 18) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = (2 + Math.random() * 4) * w / 60;
    fx.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, life: 1, decay: 0.022 + Math.random() * 0.02, size: w * (0.05 + Math.random() * 0.06), color: colors[rnd(colors.length)], kind: Math.random() < 0.4 ? 'star' : 'sq', rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4 });
  }
  runFx();
}
function confetti(n = 100) {
  const cols = ['#A6D84B', '#fff', '#F5B82E', '#5076BB', '#E5484D'];
  for (let i = 0; i < n; i++) fx.parts.push({ x: Math.random() * fx.W, y: -20 - Math.random() * fx.H * 0.4, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, life: 1, decay: 0.007, size: 6 + Math.random() * 6, color: cols[rnd(cols.length)], kind: 'sq', rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, g: 0.05 });
  runFx();
}
function runFx() {
  if (fx.raf) return;
  const step = () => {
    const c = fx.ctx; c.setTransform(fx.dpr, 0, 0, fx.dpr, 0, 0); c.clearRect(0, 0, fx.W, fx.H);
    fx.parts = fx.parts.filter((p) => p.life > 0);
    for (const p of fx.parts) {
      p.x += p.vx; p.y += p.vy; p.vy += p.g ?? 0.18; p.vx *= 0.98; p.rot = (p.rot || 0) + (p.vr || 0); p.life -= p.decay;
      if (p.grow) p.size *= p.grow;
      c.globalAlpha = Math.max(0, Math.min(1, p.life * (p.kind === 'puff' ? 0.8 : 1.4))); c.fillStyle = p.color;
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot || 0);
      if (p.kind === 'puff') { c.beginPath(); c.arc(0, 0, p.size, 0, Math.PI * 2); c.fill(); }
      else if (p.kind === 'star') { c.beginPath(); for (let i = 0; i < 5; i++) { const a = (i * 4 * Math.PI) / 5 - Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * p.size, Math.sin(a) * p.size); } c.closePath(); c.fill(); }
      else c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      c.restore();
    }
    c.globalAlpha = 1;
    if (fx.parts.length) fx.raf = requestAnimationFrame(step); else { fx.raf = 0; c.clearRect(0, 0, fx.W, fx.H); }
  };
  fx.raf = requestAnimationFrame(step);
}
function bigText(html, cls = '', ms = 1000, top = 42) {
  const d = document.createElement('div'); d.className = `cr-big ${cls}`; d.style.top = `${top}%`; d.innerHTML = html; $('fxl').appendChild(d);
  d.animate([
    { transform: 'translate(-50%,-50%) scale(.2) rotate(-12deg)', opacity: 0 },
    { transform: 'translate(-50%,-50%) scale(1.25) rotate(-4deg)', opacity: 1, offset: 0.18 },
    { transform: 'translate(-50%,-50%) scale(1) rotate(-4deg)', opacity: 1, offset: 0.3 },
    { transform: 'translate(-50%,-50%) scale(1.05) rotate(-4deg)', opacity: 1, offset: 0.78 },
    { transform: 'translate(-50%,-60%) scale(1.4) rotate(-4deg)', opacity: 0 },
  ], { duration: ms, easing: 'ease-out' }).finished.then(() => d.remove());
}
function floatText(text, x, y, cls = '') {
  const d = document.createElement('div'); d.className = `cr-pts ${cls}`; d.textContent = text;
  d.style.left = `${x}px`; d.style.top = `${y}px`; $('fxl').appendChild(d);
  d.animate([{ transform: 'translate(-50%,-20%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-70%) scale(1.1)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%,-160%) scale(.9)', opacity: 0 }], { duration: 900, easing: 'ease-out' }).finished.then(() => d.remove());
}
function shake(el, power = 1) {
  const p = 5 * power;
  el.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${-p}px,${p * 0.4}px)` }, { transform: `translate(${p}px,${-p * 0.4}px)` }, { transform: `translate(${-p * 0.5}px,0)` }, { transform: 'translate(0,0)' }], { duration: 300 });
}

/* ============================================================
   SAMARRETES, DORSALS I PLANXA
   ============================================================ */
function shirtSVG(num, gold) {
  const n = num == null ? '' : String(num);
  const fill = gold ? 'url(#goldTxt)' : '#fff', stroke = gold ? '#6B4A00' : '#8CD234';
  return `<svg viewBox="0 0 100 112" aria-hidden="true">
    <defs><linearGradient id="goldTxt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3B0"/><stop offset=".5" stop-color="#F5C33B"/><stop offset="1" stop-color="#B07A0A"/></linearGradient></defs>
    <path d="M30,8 L42,4 Q50,13 58,4 L70,8 L93,22 L83,43 L74,38 L74,106 L26,106 L26,38 L17,43 L7,22 Z" fill="#16214D" stroke="#0A0F2A" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M30,8 L42,4 Q50,13 58,4 L70,8 L93,22 L88,32 L70,22 L30,22 L12,32 L7,22 Z" fill="#8CD234"/>
    <path d="M26,46 L31,46 L31,106 L26,106 Z M69,46 L74,46 L74,106 L69,106 Z" fill="#8CD234"/>
    <g class="pl-num">${n ? `<text x="50" y="${n.length > 1 ? 86 : 88}" text-anchor="middle" font-family="Bungee, Montserrat, Arial, sans-serif" font-weight="900" font-size="${n.length > 1 ? 34 : 42}" fill="${fill}" stroke="${stroke}" stroke-width="2" paint-order="stroke"${gold ? ' stroke-dasharray="3 2"' : ''}>${n}</text>` : '<rect x="36" y="56" width="28" height="34" rx="4" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="2" stroke-dasharray="4 4"/>'}</g>
  </svg>`;
}
const IRON = `<svg viewBox="0 0 120 80" aria-hidden="true">
  <path d="M10,66 Q12,34 46,28 L104,26 Q114,26 114,38 L114,66 Z" fill="#E9EEF7" stroke="#5A6380" stroke-width="3" stroke-linejoin="round"/>
  <path d="M8,66 L116,66 L116,74 Q60,78 8,74 Z" fill="#9AA6C2" stroke="#5A6380" stroke-width="3"/>
  <path d="M52,28 Q54,6 76,6 L96,6 Q104,6 104,14 L104,26" fill="none" stroke="#2F6FED" stroke-width="7" stroke-linecap="round"/>
  <circle cx="80" cy="46" r="7" fill="#E5484D"/><path d="M24,58 Q40,40 70,40" stroke="#fff" stroke-width="4" fill="none" opacity=".7" stroke-linecap="round"/>
</svg>`;

const G = { gen: 0, phase: 'idle', score: 0, teams: 0, errors: 0, streak: 0, best: 0, golds: 0, time: 60000, t0: 0, tLast: 0, lastTickSec: 99, team: [], pos: 0, tTeam: 0, lock: false };

function trapsFor(n) { return n < 3 ? 1 : n < 8 ? 2 : 3; }

function newTeam(animate = true) {
  const pool = shuffle(roster.slice());
  const team = pool.slice(0, 5);
  const traps = pool.slice(5, 5 + trapsFor(G.teams + G.errors));
  // dorsal brodat (daurat) de tant en tant
  const goldIdx = G.teams + G.errors >= 2 && Math.random() < 0.22 ? rnd(5) : -1;
  G.team = team.map((p, i) => ({ ...p, gold: i === goldIdx, done: false }));
  G.pos = 0; G.tTeam = performance.now();
  // samarretes
  const sh = $('shirts');
  sh.innerHTML = G.team.map((p, i) => `<div class="pl-shirt${p.gold ? ' gold' : ''}${i === 0 ? ' cur' : ''}" data-i="${i}">
      <div class="pl-name">${esc(p.name)}</div>${shirtSVG(null)}${p.gold ? '<div class="pl-tag">🧵 brodat</div>' : ''}</div>`).join('');
  if (animate) [...sh.children].forEach((el, i) => el.animate([{ transform: 'translateX(120vw) rotate(12deg)' }, { transform: 'translateX(-6%) rotate(-3deg)', offset: 0.75 }, { transform: 'none' }], { duration: 380, delay: i * 45, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }));
  // dorsals a la safata
  const patches = shuffle([...G.team.map((p) => ({ number: p.number, gold: p.gold })), ...traps.map((p) => ({ number: p.number, gold: false }))]);
  const tr = $('tray');
  tr.style.setProperty('--n', patches.length);
  tr.innerHTML = patches.map((p) => `<button class="pl-patch${p.gold ? ' gold' : ''}" data-n="${p.number}"><span>${p.number}</span></button>`).join('');
  if (animate) [...tr.children].forEach((el, i) => el.animate([{ transform: 'scale(0) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1.15) rotate(4deg)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: 150 + i * 35, easing: 'ease-out', fill: 'backwards' }));
  hudMsg(`Dorsal de la <b>${esc(G.team[0].name)}</b>?`);
}

async function tapPatch(btn) {
  if (G.phase !== 'play' || G.lock || btn.disabled) return;
  const want = G.team[G.pos];
  const n = Number(btn.dataset.n);
  const shirtEl = $('shirts').children[G.pos];
  const gen = G.gen;
  if (n === want.number) {
    // ✅ PSSST-PAM!
    btn.disabled = true; btn.classList.add('used');
    want.done = true;
    const [x, y, w] = relPos(shirtEl);
    flyPatch(btn, shirtEl);
    ironSlam(shirtEl, x, y, w);
    shirtEl.querySelector('svg').outerHTML = shirtSVG(want.number, want.gold);
    shirtEl.classList.remove('cur'); shirtEl.classList.add('done');
    shirtEl.animate([{ transform: 'scale(1)' }, { transform: 'scale(.88, 1.08)', offset: 0.3 }, { transform: 'scale(1.08, .94)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 320 });
    SND.steam(); buzz(18);
    const tapPts = 10 * (want.gold ? 2 : 1);
    G.score += tapPts; paintScore();
    if (want.gold) { G.golds++; SND.gold(); sparks(x, y, w, ['#FFE27A', '#F5B82E', '#fff'], 26); floatText('BRODAT x2!', x, y - w * 0.4, 'gold'); addTime(2); }
    G.pos++;
    if (G.pos < 5) {
      $('shirts').children[G.pos].classList.add('cur');
      hudMsg(`Dorsal de la <b>${esc(G.team[G.pos].name)}</b>?`);
      return;
    }
    // 🎉 equip complet
    G.lock = true;
    G.teams++; G.streak++; G.best = Math.max(G.best, G.streak);
    const secs = (performance.now() - G.tTeam) / 1000;
    const speed = Math.max(0, Math.round(100 - Math.max(0, secs - 1.5) * 18));
    const mult = Math.min(G.streak, 5);
    const goldBonus = G.team.some((p) => p.gold) ? 50 : 0;
    const pts = (50 + speed + goldBonus) * mult;
    G.score += pts; paintScore(); paintStreak();
    addTime(3);
    const words = speed >= 85 ? ['LLAMPEC! ⚡', 'BRUTAL!', 'QUINA PLANXA! 🔥'] : speed >= 50 ? ['PERFECTE!', 'MOLT BÉ!', 'EQUIP A PUNT! 👕'] : ['FET!', 'A PUNT!', 'BÉ!'];
    bigText(`${words[rnd(words.length)]}<small>+${pts}${mult > 1 ? ` · ratxa x${mult}` : ''} · +3s</small>`, speed >= 85 ? 'gold' : '', 900, 30);
    SND.team(G.streak);
    const [sx, sy, sw] = relPos($('shirts'));
    sparks(sx, sy, sw / 3, ['#A6D84B', '#fff', '#F5B82E'], 30);
    if (G.streak > 0 && G.streak % 5 === 0) { confetti(90); SND.fanfare(); bigText(`RATXA DE ${G.streak}! 🏆`, 'gold', 1300, 58); }
    await sleep(420); if (gen !== G.gen) return;
    await swapOut(1);
    if (gen !== G.gen || G.phase !== 'play') return;
    newTeam(); G.lock = false;
  } else {
    // ❌ Error: es veu quin era, −2 s i SEGÜENT!
    G.lock = true; G.errors++; G.streak = 0; paintStreak();
    SND.bad(); buzz([60, 40, 60]);
    btn.classList.add('wrong');
    shirtEl.classList.add('bad');
    shirtEl.querySelector('svg').outerHTML = shirtSVG(want.number, false);
    shirtEl.insertAdjacentHTML('beforeend', '<div class="pl-x">✕</div>');
    const right = [...$('tray').children].find((b) => Number(b.dataset.n) === want.number);
    right?.classList.add('hint');
    shake($('shirts'), 1.4);
    addTime(-2);
    hudMsg(`❌ La <b>${esc(want.name)}</b> porta el <b>${want.number}</b>!`);
    bigText('SEGÜENT!', 'fire', 800, 30);
    await sleep(900); if (gen !== G.gen) return;
    await swapOut(-1);
    if (gen !== G.gen || G.phase !== 'play') return;
    newTeam(); G.lock = false;
  }
}
function flyPatch(btn, shirtEl) {
  const a = btn.getBoundingClientRect(), b = shirtEl.querySelector('svg').getBoundingClientRect();
  const clone = btn.cloneNode(true); clone.className = btn.className.replace('used', '') + ' fly';
  Object.assign(clone.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  document.body.appendChild(clone);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height * 0.68 - (a.top + a.height / 2);
  clone.animate([{ transform: 'translate(0,0) scale(1) rotate(0)' }, { transform: `translate(${dx}px,${dy}px) scale(.5) rotate(-15deg)` }], { duration: 160, easing: 'ease-in' }).finished.then(() => clone.remove());
}
function ironSlam(shirtEl, x, y, w) {
  const iron = document.createElement('div'); iron.className = 'pl-iron'; iron.innerHTML = IRON;
  iron.style.left = `${x}px`; iron.style.top = `${y}px`; iron.style.width = `${w * 1.15}px`;
  $('fxl').appendChild(iron);
  iron.animate([
    { transform: 'translate(-50%,-140%) rotate(-12deg)', opacity: 0 },
    { transform: 'translate(-50%,-20%) rotate(0)', opacity: 1, offset: 0.35 },
    { transform: 'translate(-50%,-14%) rotate(0) scaleY(.92)', opacity: 1, offset: 0.5 },
    { transform: 'translate(-40%,-20%) rotate(4deg)', opacity: 1, offset: 0.7 },
    { transform: 'translate(-50%,-150%) rotate(-8deg)', opacity: 0 },
  ], { duration: 430, easing: 'ease-out' }).finished.then(() => iron.remove());
  setTimeout(() => { steam(x, y, w); floatText('PSSST!', x, y - w * 0.55, 'steam'); }, 150);
}
async function swapOut(dir) {
  const els = [...$('shirts').children];
  els.forEach((el, i) => el.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${dir > 0 ? -120 : 0}vw) translateY(${dir > 0 ? 0 : 40}px) rotate(${dir > 0 ? -10 : 8}deg)`, opacity: dir > 0 ? 1 : 0 }], { duration: 260, delay: i * 25, easing: 'ease-in', fill: 'forwards' }));
  [...$('tray').children].forEach((el) => el.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(0)', opacity: 0 }], { duration: 200, fill: 'forwards' }));
  await sleep(330);
}

/* ============================================================
   RELLOTGE I HUD
   ============================================================ */
function hudMsg(html) { $('hudMsg').innerHTML = html; }
function paintScore() { $('hudScore').textContent = G.score.toLocaleString('ca-ES'); }
function paintStreak() {
  $('hudStreak').textContent = G.streak > 1 ? `x${Math.min(G.streak, 5)}` : '–';
  $('hudStreakBox').classList.toggle('hot', G.streak >= 3);
  if (G.streak > 1) $('hudStreakBox').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.2)' }, { transform: 'scale(1)' }], { duration: 300 });
}
function paintTime() {
  const t = Math.max(0, Math.ceil(G.time / 1000));
  $('hudTime').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  $('hudBar').style.transform = `scaleX(${Math.min(1, G.time / 60000)})`;
  $('hudTimeBox').classList.toggle('low', t <= 10);
  $('hudTimeBox').classList.toggle('run', G.phase === 'play');
}
function addTime(sec) {
  if (G.phase !== 'play') return;
  G.time = Math.max(0, G.time + sec * 1000); paintTime();
  const box = $('hudTimeBox'); box.dataset.plus = `${sec > 0 ? '+' : '−'}${Math.abs(sec)}s`;
  box.classList.toggle('minus', sec < 0);
  box.classList.remove('plus'); void box.offsetWidth; box.classList.add('plus');
  if (sec > 0) SND.time();
}
setInterval(() => {
  const now = performance.now(), dt = now - (G.tLast || now); G.tLast = now;
  if (G.phase !== 'play' || document.hidden) return;
  G.time -= dt; paintTime();
  const s = Math.ceil(G.time / 1000);
  if (s <= 10 && s !== G.lastTickSec && s > 0) { G.lastTickSec = s; SND.tick(); }
  if (G.time <= 0) { G.time = 0; paintTime(); finish(); }
}, 100);

/* ============================================================
   PARTIDA
   ============================================================ */
function show(id) { ['intro', 'game', 'over'].forEach((v) => $(v).classList.toggle('hidden', v !== id)); document.body.classList.toggle('playing', id === 'game'); }
async function startGame() {
  SND.init();
  if (roster.length < 8) { toast('Falten jugadores a la plantilla'); return; }
  if (!player && !(await register())) return;
  G.gen++;
  Object.assign(G, { phase: 'ready', score: 0, teams: 0, errors: 0, streak: 0, best: 0, golds: 0, time: 60000, lastTickSec: 99, lock: true });
  show('game'); paintScore(); paintStreak(); paintTime();
  await new Promise((r) => requestAnimationFrame(r));
  fxResize();
  newTeam();
  const gen = G.gen;
  bigText('PREPARADES?', '', 800, 30); SND.tone(440, 0.15, { type: 'square', vol: 0.08 });
  await sleep(850); if (gen !== G.gen) return;
  bigText('PLANXA! 🔥', 'gold', 800, 30); SND.combo(3);
  G.phase = 'play'; G.t0 = performance.now(); G.tTeam = performance.now(); G.tLast = 0; G.lock = false;
  paintTime();
}
async function finish() {
  if (G.phase !== 'play') return;
  G.phase = 'over-anim'; G.lock = true;
  const gen = G.gen;
  SND.buzzer(); buzz([100, 60, 200]);
  bigText('⏰ TEMPS!', 'fire', 1300, 40);
  await sleep(1400); if (gen !== G.gen) return;
  G.phase = 'over';
  const dur = Math.round(performance.now() - G.t0);
  $('finalScore').textContent = G.score.toLocaleString('ca-ES');
  const mins = Math.floor(dur / 60000), secs = Math.round((dur % 60000) / 1000);
  $('finalInfo').innerHTML = `👕 <b>${G.teams}</b> equips planxats · ${G.teams * 5 + 0} dorsals · millor ratxa <b>${G.best}</b>${G.golds ? ` · 🧵 ${G.golds} brodats` : ''}<br>⏱️ ${mins ? `${mins} min ` : ''}${secs} s · ${G.errors} ${G.errors === 1 ? 'error' : 'errors'}`;
  show('over');
  SND.fanfare();
  if (!player || G.score <= 0) return;
  try {
    const { error } = await sb.rpc('game_submit', { p_player: player.id, p_token: player.token, p_game: GAME, p_score: G.score, p_rounds: G.teams, p_duration_ms: dur });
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
  if (!rows.length) return '<p class="rx-hint">Encara no hi ha cap puntuació. Sigues el primer! 👕</p>';
  return rows.map((r) => `<div class="gp-row ${player && r.player_id === player.id ? 'me' : ''}">
      <span class="gp-medal">${medal(r.pos)}</span>
      <span class="gp-nick">${esc(r.nickname)}${r.family ? `<small>família de ${esc(r.family)}</small>` : ''}</span>
      <span class="gp-sc">${r.score.toLocaleString('ca-ES')}<small>${r.rounds} equips</small></span></div>`).join('');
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
$('helpBtn').onclick = () => $('help').classList.remove('hidden');
$('helpClose').onclick = () => $('help').classList.add('hidden');
$('help').addEventListener('click', (e) => { if (e.target === $('help')) $('help').classList.add('hidden'); });
$('againBtn').onclick = startGame;
$('tray').addEventListener('pointerdown', (e) => { const b = e.target.closest('.pl-patch'); if (b) { e.preventDefault(); SND.init(); tapPatch(b); } });
$('soundBtn').onclick = () => { SND.on = !SND.on; localStorage.setItem('mb_crush_sound', SND.on ? 'on' : 'off'); SND.init(); paintSound(); if (SND.on) SND.steam(); };
$('quitBtn').onclick = () => {
  if (G.phase !== 'play' && G.phase !== 'ready') return;
  if (!confirm('Vols sortir del joc? Aquesta partida no comptarà.')) return;
  G.gen++; G.phase = 'idle'; G.lock = false;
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
    roster = (data || []).filter((p) => p.number != null);
    paintWho();
    $('miniRank').innerHTML = rankRows((await loadRank('all', 5)));
  } catch (e) { console.error(e); toast('Error de connexió'); }
})();
