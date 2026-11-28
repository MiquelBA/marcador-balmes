/* Tema de Nadal: s'activa sol de l'1 de desembre al 7 de gener.
   A l'entorn de proves sempre és actiu (per poder-lo revisar). ?tema=nadal / ?tema=normal ho forcen. */
import { ENV } from './config.js?v=13';

export function isXmas(now = new Date()) {
  const q = new URLSearchParams(location.search).get('tema');
  if (q === 'nadal') return true;
  if (q === 'normal') return false;
  if (ENV === 'proves') return true;
  const m = now.getMonth() + 1, d = now.getDate();
  return m === 12 || (m === 1 && d <= 7);
}

export function applyXmas({ garland = true } = {}) {
  if (!isXmas()) return false;
  document.body.classList.add('xmas');
  startSnow();
  if (garland) addGarland();
  if (garland) addSnowCaps(['.board .team-name', '.board .clock-box']);
  return true;
}

/* ---------- Neu (darrere del contingut) ---------- */
function startSnow() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas');
  c.className = 'snow';
  c.setAttribute('aria-hidden', 'true');
  document.body.prepend(c);
  const ctx = c.getContext('2d');
  let W = 0, H = 0, flakes = [];
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  function resize() {
    W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr;
    const n = Math.round(Math.min(110, (innerWidth * innerHeight) / 9000));
    flakes = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H, r: (0.8 + Math.random() * 2.4) * dpr,
      s: (0.25 + Math.random() * 0.7) * dpr, w: Math.random() * Math.PI * 2, o: 0.35 + Math.random() * 0.5,
    }));
  }
  resize();
  addEventListener('resize', resize);
  (function frame() {
    ctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      f.y += f.s; f.w += 0.012; f.x += Math.sin(f.w) * 0.35 * dpr;
      if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${f.o})`; ctx.fill();
    }
    requestAnimationFrame(frame);
  })();
}

/* ---------- Atzar fix (perquè la decoració no canviï a cada redibuix) ---------- */
function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/* Corba suau que passa per tots els punts (Catmull-Rom → Bézier) */
function smoothPath(pts) {
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

/* ---------- Garlanda d'avet amb boles de Nadal ---------- */
const BAUBLES = [
  { base: '#C8102E', light: '#FF6B6B', dark: '#5E0010' },   // vermell
  { base: '#C9A227', light: '#FFE38A', dark: '#6B5208' },   // daurat
  { base: '#1E6B35', light: '#6FD18A', dark: '#0A2E15' },   // verd avet
  { base: '#83BB26', light: '#D4F57E', dark: '#3F6110' },   // verd de l'escola
  { base: '#B9C3D0', light: '#FFFFFF', dark: '#5C6775' },   // plata
  { base: '#1F3685', light: '#7E96E6', dark: '#0A1338' },   // blau de l'escola
];
function baubleDefs() {
  return BAUBLES.map((c, i) => `
    <radialGradient id="bb${i}" cx="35%" cy="30%" r="75%">
      <stop offset="0" stop-color="${c.light}"/><stop offset=".35" stop-color="${c.base}"/><stop offset=".85" stop-color="${c.dark}"/><stop offset="1" stop-color="${c.dark}"/>
    </radialGradient>`).join('') + `
    <linearGradient id="bcap" x1="0" x2="1"><stop offset="0" stop-color="#8A6A12"/><stop offset=".35" stop-color="#FFE9A3"/><stop offset=".6" stop-color="#C9A227"/><stop offset="1" stop-color="#6B5208"/></linearGradient>
    <radialGradient id="bglow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="ribbon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0475A"/><stop offset="1" stop-color="#9E0F22"/></linearGradient>`;
}
function bauble(x, y0, len, r, ci, rnd, i) {
  const cy = y0 + len + r * 0.35 + r;          // centre de la bola
  const capH = r * 0.42, capW = r * 0.62;
  const deco = rnd();
  let pattern = '';
  if (deco < 0.3) {                             // franja amb purpurina
    pattern = `<path d="M${x - r * .96},${cy + r * .08} Q${x},${cy + r * .42} ${x + r * .96},${cy + r * .08}" fill="none" stroke="#FFE38A" stroke-width="${r * .16}" stroke-dasharray="${r * .05} ${r * .09}" stroke-linecap="round" opacity=".9"/>`;
  } else if (deco < 0.5) {                      // floc de neu pintat
    const s = r * .38;
    pattern = `<g stroke="#fff" stroke-width="${Math.max(1, r * .07)}" stroke-linecap="round" opacity=".85">${[0, 60, 120].map((a) => `<line x1="${x}" y1="${cy + r * .15 - s}" x2="${x}" y2="${cy + r * .15 + s}" transform="rotate(${a} ${x} ${cy + r * .15})"/>`).join('')}</g>`;
  }
  return `<g class="bauble" style="transform-origin:${x}px ${y0}px;animation-delay:${(-i * 0.7).toFixed(2)}s;animation-duration:${(3.4 + rnd() * 1.8).toFixed(2)}s">
    <line x1="${x}" y1="${y0}" x2="${x}" y2="${cy - r - capH + 2}" stroke="#D8B64A" stroke-width="1.2"/>
    <circle cx="${x}" cy="${cy - r - capH - 1}" r="${capW * .28}" fill="none" stroke="#C9A227" stroke-width="1.4"/>
    <ellipse cx="${x + r * .12}" cy="${cy + r * .1}" rx="${r * 1.02}" ry="${r * 1.02}" fill="#000" opacity=".25"/>
    <circle cx="${x}" cy="${cy}" r="${r}" fill="url(#bb${ci})"/>
    ${pattern}
    <path d="M${x - r * .55},${cy + r * .62} Q${x + r * .1},${cy + r * .95} ${x + r * .68},${cy + r * .42}" fill="none" stroke="#fff" stroke-width="${r * .1}" stroke-linecap="round" opacity=".28"/>
    <ellipse cx="${x - r * .38}" cy="${cy - r * .42}" rx="${r * .26}" ry="${r * .16}" fill="url(#bglow)" transform="rotate(-35 ${x - r * .38} ${cy - r * .42})"/>
    <circle cx="${x - r * .42}" cy="${cy - r * .45}" r="${r * .07}" fill="#fff"/>
    <rect x="${x - capW / 2}" y="${cy - r - capH + 2}" width="${capW}" height="${capH}" rx="${capH * .25}" fill="url(#bcap)"/>
    <path d="M${x - capW / 2 + 1},${cy - r + 2} h${capW - 2}" stroke="#6B5208" stroke-width="1" opacity=".6"/>
  </g>`;
}
function bow(x, y, s) {
  return `<g class="bow" transform="translate(${x} ${y}) scale(${s})">
    <path d="M-4,6 C-9,14 -14,20 -20,26 L-12,28 L-9,23 L-5,28 C-2,20 0,14 2,8 Z" fill="url(#ribbon)" stroke="#6E0716" stroke-width="1.2"/>
    <path d="M4,6 C9,14 14,20 20,26 L12,28 L9,23 L5,28 C2,20 0,14 -2,8 Z" fill="url(#ribbon)" stroke="#6E0716" stroke-width="1.2"/>
    <path d="M0,4 C-14,-14 -38,-12 -36,2 C-34,14 -14,12 0,4 Z" fill="url(#ribbon)" stroke="#6E0716" stroke-width="1.2"/>
    <path d="M0,4 C14,-14 38,-12 36,2 C34,14 14,12 0,4 Z" fill="url(#ribbon)" stroke="#6E0716" stroke-width="1.2"/>
    <path d="M-28,0 C-22,-4 -12,-2 -6,2" fill="none" stroke="#fff" stroke-width="1.5" opacity=".35"/>
    <path d="M28,0 C22,-4 12,-2 6,2" fill="none" stroke="#000" stroke-width="1.5" opacity=".2"/>
    <ellipse cx="0" cy="4" rx="7" ry="6.5" fill="#C8102E" stroke="#6E0716" stroke-width="1.2"/>
    <ellipse cx="-2" cy="2" rx="2.5" ry="1.8" fill="#fff" opacity=".45"/>
  </g>`;
}
function addGarland() {
  const g = document.createElement('div');
  g.className = 'garland';
  g.setAttribute('aria-hidden', 'true');
  document.body.appendChild(g);
  function draw() {
    const W = innerWidth;
    const H = Math.round(Math.max(64, Math.min(104, innerHeight * 0.2)));
    const band = Math.round(Math.max(16, Math.min(24, innerHeight * 0.05)));
    const rnd = seeded(1225);
    const yAt = (x) => band * 0.45 + Math.sin((x / W) * Math.PI * 4) * 2.5;
    // agulles d'avet (diverses capes de verds)
    const greens = ['#0F3B1A', '#174F24', '#1F6530', '#2A7A3B', '#3B8F4A'];
    let needles = '';
    for (let layer = 0; layer < 3; layer++) {
      for (let x = -12; x < W + 12; x += 3.2) {
        const by = yAt(x);
        for (let k = 0; k < 2; k++) {
          const ang = (rnd() < 0.5 ? -1 : 1) * (0.35 + rnd() * 1.1) + Math.PI / 2;
          const L = band * (0.45 + rnd() * 0.5) * (layer === 2 ? 0.75 : 1);
          const x2 = x + Math.cos(ang) * L * 0.9, y2 = by + Math.sin(ang) * L * (rnd() < .35 ? -0.55 : 0.75);
          needles += `<line x1="${x.toFixed(1)}" y1="${by.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${greens[Math.min(4, layer + Math.floor(rnd() * 3))]}"/>`;
        }
      }
    }
    // neu sobre la garlanda
    let snow = '';
    for (let x = 0; x < W; x += 9 + rnd() * 14) {
      const y = yAt(x) - band * 0.28 + rnd() * 3;
      snow += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(3 + rnd() * 6).toFixed(1)}" ry="${(1.6 + rnd() * 1.8).toFixed(1)}" fill="#fff" opacity="${(.75 + rnd() * .25).toFixed(2)}"/>`;
    }
    // pinyes
    let cones = '';
    for (let x = 60 + rnd() * 40; x < W - 40; x += 180 + rnd() * 120) {
      if (Math.abs(x - W / 2) < 90) continue;
      const y = yAt(x) + band * 0.25;
      cones += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="8" fill="#6B4226" stroke="#3E2514" stroke-width="1.2"/>
        <path d="M${x - 4},${y - 2} q4,3 8,0 M${x - 4.5},${y + 2} q4.5,3 9,0" stroke="#3E2514" stroke-width="1" fill="none"/>`;
    }
    // boles (mai al centre, on hi ha el rellotge i el llaç)
    let balls = '';
    const n = Math.max(8, Math.round(W / 62));
    const clear = Math.min(160, W * 0.14);
    // zones on no han de tapar res (nom de l'escola, rellotge, quart)
    const avoid = ['.board .brand-text', '.board .clock-wrap', '.board .period-box', '.board .emblem']
      .map((q) => document.querySelector(q)?.getBoundingClientRect()).filter((rc) => rc && rc.width);
    const slots = n * 2;
    for (let i = 0, placed = 0; i < slots && placed < n; i++) {
      const x = 20 + ((i + 0.2 + rnd() * 0.6) / slots) * (W - 40);
      if (rnd() < 0.18) continue;
      if (Math.abs(x - W / 2) < clear) continue;
      let r = band * (0.42 + rnd() * 0.4);
      let len = (H - band - r * 2.6) * (0.08 + rnd() * 0.55);
      const topY = yAt(x) + band * 0.25;
      for (const rc of avoid) {
        if (x + r > rc.left - 4 && x - r < rc.right + 4) {
          let maxLen = rc.top - 6 - topY - r * 2.6;
          if (maxLen < 1) { r = Math.max(band * 0.3, (rc.top - 8 - topY) / 2.8); maxLen = rc.top - 6 - topY - r * 2.6; }
          len = Math.min(len, maxLen);
        }
      }
      if (len < 0) continue;
      balls += bauble(x, yAt(x) + band * 0.25, len, r, Math.floor(rnd() * BAUBLES.length), rnd, placed);
      placed++;
    }
    g.style.height = `${H}px`;
    document.documentElement.style.setProperty('--garland-h', `${band + 6}px`);
    g.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <defs>${baubleDefs()}</defs>
      ${balls}
      <g stroke-width="2.2" stroke-linecap="round">${needles}</g>
      ${cones}${snow}
      ${bow(W / 2, yAt(W / 2) + 1, Math.max(.5, Math.min(.8, band / 28)))}
    </svg>`;
  }
  draw();
  addEventListener('resize', draw);
  const board = document.querySelector('.board');
  if (board && 'ResizeObserver' in window) new ResizeObserver(() => draw()).observe(board);
}

/* ---------- Neu acumulada (forma orgànica, feta a mida de cada requadre) ---------- */
function addSnowCaps(selectors) {
  const els = selectors.flatMap((s) => [...document.querySelectorAll(s)]);
  els.forEach((el, idx) => {
    const cap = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    cap.setAttribute('class', 'snowcap');
    cap.setAttribute('aria-hidden', 'true');
    // germà de l'element (no fill), perquè el text del requadre es reescriu sovint
    const host = el.parentElement;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.insertBefore(cap, el.nextSibling);
    const icicles = el.classList.contains('clock-box');
    const draw = () => {
      const w = el.offsetWidth, h = el.offsetHeight;
      if (!w) return;
      const rnd = seeded(77 + idx * 13);
      const th = Math.max(7, Math.min(22, h * 0.24));      // gruix màxim de la neu
      const over = th * 0.35;                              // sobresurt pels costats
      const W = w + over * 2, Htot = th + th * 1.6;
      const base = th + 2;                                 // línia de la vora de dalt del requadre
      // contorn de dalt: munt irregular, més gruixut al mig
      const top = [];
      const N = Math.max(7, Math.round(w / 22));
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        const bulge = Math.pow(Math.sin(Math.PI * t), 0.6);
        const wobble = (rnd() - 0.5) * th * 0.45;
        top.push([t * W, base - (th * 0.25 + th * 0.75 * bulge) + wobble * bulge]);
      }
      top[0][1] = base - th * 0.1; top[N][1] = base - th * 0.15;
      // vora de baix: segueix la vora del requadre i fa alguna gota que penja
      const bottom = [];
      const M = Math.max(6, Math.round(w / 26));
      for (let i = M; i >= 0; i--) {
        const t = i / M;
        const drip = rnd() < 0.35 && i > 0 && i < M ? th * (0.3 + rnd() * 0.5) : th * 0.12 * rnd();
        bottom.push([over + t * w, base + drip]);
      }
      const d = smoothPath(top) + ` L${bottom[0][0].toFixed(1)},${bottom[0][1].toFixed(1)} ` + smoothPath(bottom).slice(1) + ' Z';
      // caramells de gel (només al rellotge, a les cantonades)
      let ice = '';
      if (icicles) {
        [[0.1, 1], [0.15, 0.6], [0.86, 0.8], [0.9, 1.2]].forEach(([t, k]) => {
          const x = over + t * w, L = th * 1.3 * k;
          ice += `<path d="M${(x - 3).toFixed(1)},${base} L${x.toFixed(1)},${(base + L).toFixed(1)} L${(x + 3).toFixed(1)},${base} Z" fill="url(#ice${idx})" opacity=".9"/>`;
        });
      }
      // purpurina
      let sparkle = '';
      for (let i = 0; i < Math.round(w / 30); i++) {
        const x = over + rnd() * w, y = base - th * (0.2 + rnd() * 0.6);
        sparkle += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.6 + rnd() * 0.9).toFixed(1)}" fill="#fff"/>`;
      }
      cap.setAttribute('width', W); cap.setAttribute('height', Htot);
      cap.setAttribute('viewBox', `0 0 ${W} ${Htot}`);
      cap.style.left = `${el.offsetLeft - over}px`; cap.style.top = `${el.offsetTop - base}px`;
      cap.innerHTML = `<defs>
          <linearGradient id="sn${idx}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#F4F8FF"/><stop offset="1" stop-color="#C9D6EC"/></linearGradient>
          <linearGradient id="ice${idx}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8F4FF"/><stop offset="1" stop-color="#9CC7F0" stop-opacity=".2"/></linearGradient>
        </defs>
        ${ice}
        <path d="${d}" fill="#0A1240" opacity=".25" transform="translate(0 2.5)"/>
        <path d="${d}" fill="url(#sn${idx})"/>
        <path d="${smoothPath(top.map(([x, y]) => [x, y + th * 0.18]))}" fill="none" stroke="#fff" stroke-width="${(th * 0.18).toFixed(1)}" stroke-linecap="round" opacity=".7"/>
        ${sparkle}`;
    };
    draw();
    if ('ResizeObserver' in window) new ResizeObserver(draw).observe(el);
    else addEventListener('resize', draw);
  });
}

/* Colors per al confeti de final de partit */
export const XMAS_COLORS = ['#D62C3A', '#83BB26', '#F5C542', '#FFFFFF', '#2F7D32'];
