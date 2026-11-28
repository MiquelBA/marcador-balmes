/* Tema de Nadal: s'activa sol de l'1 de desembre al 7 de gener.
   A l'entorn de proves sempre és actiu (per poder-lo revisar). ?tema=nadal / ?tema=normal ho forcen. */
import { ENV } from './config.js?v=10';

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

/* ---------- Garlanda de boles a dalt (en píxels reals, perquè les boles siguin rodones) ---------- */
function addGarland() {
  const g = document.createElement('div');
  g.className = 'garland';
  g.setAttribute('aria-hidden', 'true');
  document.body.appendChild(g);
  const colors = ['#D62C3A', '#83BB26', '#F5C542', '#5076BB', '#FFFFFF'];
  function draw() {
    const W = innerWidth, H = Math.round(Math.max(34, Math.min(56, innerHeight * 0.13)));
    const sags = W > H * 12 ? 4 : 2;            // sempre amb un punt alt al centre (on hi ha el rellotge)
    const depth = H * 0.32, top = 3;
    const yAt = (x) => { const seg = W / sags; const t = (x % seg) / seg; return top + Math.sin(t * Math.PI) * depth; };
    let path = `M0,${top}`;
    for (let k = 0; k < sags; k++) { const x0 = k * W / sags, x1 = (k + 1) * W / sags; path += ` Q${(x0 + x1) / 2},${top + depth * 2} ${x1},${top}`; }
    const n = Math.max(8, Math.round(W / 46));
    let balls = '';
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * (W / n);
      const y = yAt(x);
      const r = Math.round(H * (i % 3 === 1 ? 0.17 : 0.13));
      const col = colors[i % colors.length];
      balls += `<g class="gb" style="animation-delay:${(i % 6) * 0.35}s;transform-origin:${x}px ${y}px">
        <line x1="${x}" y1="${y}" x2="${x}" y2="${y + 5}" stroke="#C9A227" stroke-width="2"/>
        <rect x="${x - 3}" y="${y + 4}" width="6" height="4" rx="1" fill="#C9A227"/>
        <circle cx="${x}" cy="${y + 8 + r}" r="${r}" fill="${col}" stroke="rgba(0,0,0,.25)" stroke-width="1"/>
        <circle cx="${x - r * 0.35}" cy="${y + 8 + r * 0.6}" r="${r * 0.3}" fill="#fff" opacity=".6"/></g>`;
    }
    g.style.height = `${H}px`;
    document.documentElement.style.setProperty('--garland-h', `${H}px`);
    g.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path d="${path}" fill="none" stroke="#2F7D32" stroke-width="4"/>
      <path d="${path}" fill="none" stroke="#F5C542" stroke-width="1.5" stroke-dasharray="2 9"/>${balls}</svg>`;
  }
  draw();
  addEventListener('resize', draw);
}

/* Colors per al confeti de final de partit */
export const XMAS_COLORS = ['#D62C3A', '#83BB26', '#F5C542', '#FFFFFF', '#2F7D32'];
