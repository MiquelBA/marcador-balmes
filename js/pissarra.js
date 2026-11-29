/* ============================================================
   LA PISSARRA DEL PAU — joc de memòria amb les jugadores de l'equip
   Es dibuixa una jugada (passades entre samarretes) i s'ha de repetir.
   ============================================================ */
import { sb, teamSlug, loadTeam, esc, toast } from './common.js?v=18';
import { applyXmas } from './xmas.js?v=18';

applyXmas({ garland: false });
const $ = (id) => document.getElementById(id);
const GAME = 'pissarra';
const KEY = `mb_player_${teamSlug}`;
const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } },
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} },
  del() { try { localStorage.removeItem(KEY); } catch (e) {} },
};
const buzz = (p) => { try { navigator.vibrate?.(p); } catch (e) {} };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let team = null, roster = [], player = store.get();

/* ---------- Pista dibuixada amb retolador ---------- */
function drawCourt() {
  // Es dibuixa en píxels reals de la pissarra perquè no es deformi ni en vertical ni en horitzontal
  const svg = document.querySelector('.gp-court');
  const { width: W, height: H } = $('board').getBoundingClientRect();
  if (!W || !H) return;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const u = Math.min(W, H * 1.6), cx = W / 2, by = Math.max(10, H * 0.06), m = Math.max(8, W * 0.03);
  const lw = u * 0.12, ll = u * 0.27, r3x = Math.min(W / 2 - m * 1.6, u * 0.39), r3y = u * 0.11, d3 = u * 0.5, my = H - Math.max(8, H * 0.03);
  const blue = '#2457C5', sw = Math.max(3, u * 0.005);
  const wob = (d) => `<path d="${d}" fill="none" stroke="${blue}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>`;
  svg.innerHTML = [
    wob(`M${m},${by} L${W - m},${by + 2}`),                                        // línia de fons
    wob(`M${cx - lw},${by} L${cx - lw - 2},${by + ll} L${cx + lw},${by + ll + 2} L${cx + lw},${by}`), // zona
    wob(`M${cx - lw},${by + ll} C${cx - lw + 7},${by + ll + lw * 1.3} ${cx + lw - 7},${by + ll + lw * 1.3} ${cx + lw},${by + ll}`),
    wob(`M${cx - lw},${by + ll} C${cx - lw + 7},${by + ll - lw * 1.3} ${cx + lw - 7},${by + ll - lw * 1.3} ${cx + lw},${by + ll}`),
    wob(`M${cx - r3x},${by} L${cx - r3x + 2},${by + r3y} C${cx - r3x * 0.8},${by + d3} ${cx + r3x * 0.8},${by + d3} ${cx + r3x},${by + r3y} L${cx + r3x},${by}`), // línia de 3
    wob(`M${m},${my} L${W - m},${my - 2}`),                                        // mig camp
    wob(`M${cx - lw},${my} C${cx - lw + 7},${my - lw * 1.3} ${cx + lw - 7},${my - lw * 1.3} ${cx + lw},${my}`),
    `<path d="M${cx - u * 0.045},${by + u * 0.03} L${cx + u * 0.045},${by + u * 0.03}" stroke="#333" stroke-width="${sw * 1.4}" stroke-linecap="round" opacity=".55"/>`,
    `<ellipse cx="${cx}" cy="${by + u * 0.056}" rx="${u * 0.026}" ry="${u * 0.016}" fill="none" stroke="#E0631A" stroke-width="${sw}" opacity=".75"/>`,
  ].join('');
}

/* ---------- Samarretes ---------- */
const SLOTS_H = [[14, 24], [36, 27], [64, 27], [86, 24], [10, 54], [30, 52], [50, 54], [70, 52], [90, 54], [10, 84], [30, 84], [50, 84], [70, 84], [90, 84]];
// En vertical: 3 columnes; la del mig més avall per no tapar la cistella
const SLOTS_V = [[17, 11], [17, 30], [17, 49.5], [17, 69], [17, 88], [83, 11], [83, 30], [83, 49.5], [83, 69], [83, 88], [50, 22], [50, 38.5], [50, 55], [50, 71.5], [50, 88]];
const isV = () => innerHeight > innerWidth * 1.05;
let SLOTS = SLOTS_H;
function setLayout() {
  SLOTS = isV() ? SLOTS_V : SLOTS_H;
  $('board').classList.toggle('v', SLOTS === SLOTS_V);
}
function shirtSVG(p) {
  return `<svg viewBox="0 0 100 112" aria-hidden="true">
    <path d="M30,8 L42,4 Q50,13 58,4 L70,8 L93,22 L83,43 L74,38 L74,106 L26,106 L26,38 L17,43 L7,22 Z" fill="#16214D" stroke="#0A0F2A" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M30,8 L42,4 Q50,13 58,4 L70,8 L93,22 L88,32 L70,22 L30,22 L12,32 L7,22 Z" fill="#8CD234"/>
    <path d="M26,46 L31,46 L31,106 L26,106 Z M69,46 L74,46 L74,106 L69,106 Z" fill="#8CD234"/>
    <text x="50" y="40" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-weight="800" font-size="${p.name.length > 7 ? 9 : 11}" fill="#fff" letter-spacing=".5">${esc(p.name.toUpperCase())}</text>
    <text x="50" y="${String(p.number).length > 1 ? 84 : 86}" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-weight="900" font-size="${String(p.number).length > 1 ? 29 : 36}" fill="#fff" stroke="#8CD234" stroke-width="1.6" paint-order="stroke">${p.number}</text>
  </svg>`;
}
let shirts = [];   // { p, el, slot }
function placeShirts(players) {
  const box = $('shirts');
  box.innerHTML = '';
  const slots = shuffle([...SLOTS.keys()]).slice(0, players.length);
  shirts = players.map((p, i) => {
    const el = document.createElement('button');
    el.className = 'gp-shirt';
    el.setAttribute('aria-label', `${p.name}, dorsal ${p.number}`);
    el.innerHTML = shirtSVG(p);
    box.appendChild(el);
    const s = { p, el, slot: slots[i] };
    moveShirt(s, s.slot, false);
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); onTap(s); });
    return s;
  });
}
function moveShirt(s, slot, animate = true) {
  s.slot = slot;
  const [x, y] = SLOTS[slot];
  s.el.style.transition = animate ? 'left .65s cubic-bezier(.5,0,.3,1.3), top .65s cubic-bezier(.5,0,.3,1.3)' : 'none';
  s.el.style.left = `${x}%`; s.el.style.top = `${y}%`;
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function relayout() {
  const was = SLOTS;
  setLayout();
  if (was !== SLOTS && shirts.length) {
    const used = new Set();
    shirts.forEach((s) => { if (s.slot < SLOTS.length && !used.has(s.slot)) used.add(s.slot); else s.slot = -1; });
    const free = shuffle([...SLOTS.keys()].filter((i) => !used.has(i)));
    shirts.forEach((s) => { if (s.slot < 0) s.slot = free.pop(); });
  }
  shirts.forEach((s) => moveShirt(s, s.slot, false));
  drawCourt(); inkReset();
}
function center(s) {
  const b = $('board').getBoundingClientRect(), r = s.el.getBoundingClientRect();
  return [r.left - b.left + r.width / 2, r.top - b.top + r.height * 0.55];
}

/* ---------- Tinta (fletxes de retolador) ---------- */
function inkReset() {
  const ink = document.querySelector('.gp-ink');
  const b = $('board').getBoundingClientRect();
  ink.setAttribute('viewBox', `0 0 ${b.width} ${b.height}`);
  ink.innerHTML = `<defs><marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" fill="#D62C3A"/></marker></defs>`;
  return ink;
}
function drawArrow(a, b, ms, color = '#D62C3A') {
  const ink = document.querySelector('.gp-ink');
  const [x1, y1] = a, [x2, y2] = b;
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
  const ux = dx / L, uy = dy / L, pad = Math.min(46, L * 0.3);
  const sx = x1 + ux * pad, sy = y1 + uy * pad, ex = x2 - ux * pad, ey = y2 - uy * pad;
  const bend = (Math.random() < 0.5 ? -1 : 1) * Math.min(60, L * 0.18);
  const cx = (sx + ex) / 2 - uy * bend, cy = (sy + ey) / 2 + ux * bend;
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', `M${sx},${sy} Q${cx},${cy} ${ex},${ey}`);
  path.setAttribute('fill', 'none'); path.setAttribute('stroke', color); path.setAttribute('stroke-width', '5');
  path.setAttribute('stroke-linecap', 'round'); path.setAttribute('stroke-dasharray', '9 9');
  path.setAttribute('marker-end', 'url(#ah)');
  ink.appendChild(path);
  const len = path.getTotalLength();
  path.animate([{ strokeDashoffset: len, strokeDasharray: `${len} ${len}` }, { strokeDashoffset: 0, strokeDasharray: `${len} ${len}` }], { duration: ms, easing: 'ease-out', fill: 'forwards' });
  return [cx, cy];
}
async function moveBall(from, to, via, ms) {
  const ball = $('ball');
  ball.classList.remove('hidden');
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const x = (1 - t) ** 2 * from[0] + 2 * (1 - t) * t * via[0] + t * t * to[0];
    const y = (1 - t) ** 2 * from[1] + 2 * (1 - t) * t * via[1] + t * t * to[1] - Math.sin(Math.PI * t) * 18;
    pts.push({ transform: `translate(${x}px, ${y}px) translate(-50%,-50%) rotate(${t * 360}deg)` });
  }
  await ball.animate(pts, { duration: ms, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => {});
}
function ballAt(pt) { const ball = $('ball'); ball.classList.remove('hidden'); ball.animate([{ transform: `translate(${pt[0]}px, ${pt[1]}px) translate(-50%,-50%) scale(1.3)` }, { transform: `translate(${pt[0]}px, ${pt[1]}px) translate(-50%,-50%) scale(1)` }], { duration: 250, fill: 'forwards' }); }
function flash(s, cls, ms = 450) { s.el.classList.remove(cls); void s.el.offsetWidth; s.el.classList.add(cls); setTimeout(() => s.el.classList.remove(cls), ms); }

/* ---------- Partida ---------- */
const T_START = 120000, T_BONUS = 10000;
const G = { gen: 0, time: T_START, tLast: 0, round: 1, score: 0, lives: 3, seq: [], pos: 0, phase: 'idle', t0: 0, lastTap: 0, roundPts: 0, best: 0 };
function paintTime() {
  const t = Math.max(0, Math.ceil(G.time / 1000));
  $('hudTime').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  $('hudTimeBox').classList.toggle('low', t <= 10);
  $('hudTimeBox').classList.toggle('run', G.phase === 'input');
}
// El rellotge només corre quan et toca (fase 'input'), no mentre en Pau dibuixa
setInterval(() => {
  const now = performance.now(), dt = now - (G.tLast || now); G.tLast = now;
  if (G.phase !== 'input') return;
  G.time -= dt; paintTime();
  if (G.time <= 0) {
    G.time = 0; G.phase = 'between'; const g = ++G.gen; paintTime();
    hud('⏰ <b>S\'ha acabat el temps!</b>'); buzz([80, 60, 80]);
    setTimeout(() => { if (g === G.gen) gameOver('time'); }, 1300);
  }
}, 100);
function hud(msg) {
  paintTime();
  $('hudRound').textContent = G.round; $('hudScore').textContent = G.score;
  $('hudLives').textContent = '❤️'.repeat(G.lives) + '🤍'.repeat(3 - G.lives);
  if (msg) $('hudMsg').innerHTML = msg;
}
// Dificultat: 3 rondes fàcils (2, 3, 3 passades) i després +1 per ronda
const EASY = 3;
const seqLen = (r) => (r === 1 ? 2 : r <= EASY ? 3 : r);
const stepMs = (r) => (r <= EASY ? 900 : Math.max(420, 820 - (r - EASY) * 45));
const SHUFFLE_FROM = 6;
function newSequence() {
  const n = seqLen(G.round), seq = [];
  while (seq.length < n) {
    const c = shirts[Math.floor(Math.random() * shirts.length)];
    if (seq.length && seq[seq.length - 1] === c) continue;
    if (seq.length > 1 && seq[seq.length - 2] === c && shirts.length > 3) continue;
    seq.push(c);
  }
  return seq;
}
async function showRound() {
  const g = G.gen;
  G.phase = 'show';
  G.seq = newSequence(); G.pos = 0; G.roundPts = 0;
  shirts.forEach((s) => s.el.classList.remove('done', 'hint'));
  hud(`👀 Mira la jugada <small>(${G.seq.length} passades)</small>`);
  inkReset();
  $('ball').classList.add('hidden');
  await sleep(500); if (g !== G.gen) return;
  const step = stepMs(G.round);
  ballAt(center(G.seq[0])); flash(G.seq[0], 'pulse');
  await sleep(step * 0.7); if (g !== G.gen) return;
  for (let i = 1; i < G.seq.length; i++) {
    const a = center(G.seq[i - 1]), b = center(G.seq[i]);
    const via = drawArrow(a, b, step * 0.9);
    await moveBall(a, b, via, step); if (g !== G.gen) return;
    flash(G.seq[i], 'pulse');
    await sleep(step * 0.25); if (g !== G.gen) return;
  }
  await sleep(500); if (g !== G.gen) return;
  // esborrar la pissarra
  const ink = document.querySelector('.gp-ink');
  await ink.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }).finished.catch(() => {}); if (g !== G.gen) return;
  inkReset(); ink.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 1, fill: 'forwards' });
  $('ball').classList.add('hidden');
  if (G.round >= SHUFFLE_FROM) {
    hud('🔀 Les jugadores es mouen…');
    const slots = shuffle([...SLOTS.keys()]).slice(0, shirts.length);
    shirts.forEach((s, i) => moveShirt(s, slots[i]));
    await sleep(800); if (g !== G.gen) return;
  }
  G.phase = 'input'; G.lastTap = performance.now();
  hud('✋ <b>Ara tu!</b> Toca les samarretes en ordre');
}
let prevPt = null;
async function onTap(s) {
  if (G.phase !== 'input') return;
  const g = G.gen;
  const want = G.seq[G.pos];
  const now = performance.now();
  if (s === want) {
    const dt = now - G.lastTap; G.lastTap = now;
    const speed = G.pos === 0 ? 10 : Math.max(0, Math.round(10 * Math.min(1, (3000 - dt) / 1800)));
    G.roundPts += 10 + speed;
    buzz(15);
    flash(s, 'ok', 500); s.el.classList.add('done');
    const pt = center(s);
    if (G.pos > 0 && prevPt) drawArrow(prevPt, pt, 220, '#2E9B3E');
    ballAt(pt); prevPt = pt;
    G.pos++;
    if (G.pos === G.seq.length) {
      G.phase = 'between';
      const bonus = 25 * G.round;
      G.score += G.roundPts + bonus;
      popScore(`+${G.roundPts + bonus}`);
      G.round++;
      G.time += T_BONUS; popTime();
      hud(['🔥 Molt bé!', '👏 Perfecte!', '💪 Quina memòria!', '⭐ Crack!'][G.round % 4]);
      await sleep(1000); if (g !== G.gen) return;
      prevPt = null;
      showRound();
    }
  } else {
    G.phase = 'between';
    buzz([80, 60, 80]);
    flash(s, 'bad', 600);
    want.el.classList.add('hint');
    G.lives--;
    hud(`❌ Era la <b>${esc(want.p.name)} (${want.p.number})</b>`);
    await sleep(1400); if (g !== G.gen) return;
    prevPt = null;
    if (G.lives <= 0) return gameOver();
    showRound();
  }
}
function popTime() {
  const box = $('hudTimeBox'); box.classList.remove('plus'); void box.offsetWidth; box.classList.add('plus');
}
function popScore(t) {
  const e = document.createElement('div'); e.className = 'gp-pop'; e.textContent = t; $('board').appendChild(e);
  e.animate([{ opacity: 0, transform: 'translate(-50%,0) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-30%) scale(1.15)', offset: .3 }, { opacity: 0, transform: 'translate(-50%,-120%) scale(1)' }], { duration: 1000, fill: 'forwards' }).finished.then(() => e.remove());
}
function show(id) { ['intro', 'game', 'over'].forEach((v) => $(v).classList.toggle('hidden', v !== id)); document.body.classList.toggle('playing', id === 'game'); }

async function startGame() {
  if (!roster.length) { toast('Encara no hi ha la plantilla de l\'equip'); return; }
  if (!player && !(await register())) return;
  G.gen++;
  Object.assign(G, { round: 1, score: 0, lives: 3, time: T_START, t0: performance.now() });
  show('game');
  setLayout();
  drawCourt();
  placeShirts(shuffle(roster.slice()).slice(0, SLOTS.length));
  hud();
  await sleep(300);
  showRound();
}

async function gameOver(why) {
  G.phase = 'over';
  const rounds = G.round - 1;
  $('finalScore').textContent = G.score;
  $('finalInfo').innerHTML = `Has completat <b>${rounds}</b> ${rounds === 1 ? 'ronda' : 'rondes'} · jugada més llarga: <b>${rounds ? seqLen(rounds) : 0}</b> passades`;
  if (why === 'time') $('finalInfo').innerHTML = '⏰ S\'ha acabat el temps!<br>' + $('finalInfo').innerHTML;
  show('over');
  if (!player || G.score <= 0) return;
  try {
    const { error } = await sb.rpc('game_submit', { p_player: player.id, p_token: player.token, p_game: GAME, p_score: G.score, p_rounds: rounds, p_duration_ms: Math.round(performance.now() - G.t0) });
    if (error) throw error;
    const { data } = await sb.rpc('game_leaderboard', { p_team_slug: teamSlug, p_game: GAME, p_period: 'week', p_limit: 100 });
    const me = (data || []).find((r) => r.player_id === player.id);
    if (me) $('finalInfo').innerHTML += `<br>${me.pos === 1 ? '👑 Ets el <b>número 1</b> de la setmana!' : `Vas <b>${me.pos}è</b> al rànquing de la setmana (millor: ${me.score})`}`;
  } catch (e) {
    if (/Jugador no vàlid/.test(e.message || '')) { store.del(); player = null; }
    toast('No s\'ha pogut guardar la puntuació');
  }
}

/* ---------- Jugador (sobrenom) ---------- */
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
      <span class="gp-sc">${r.score}<small>${r.rounds} rondes</small></span></div>`).join('');
}
async function openRank(period = 'week') {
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
$('quitBtn').onclick = () => {
  if (G.phase === 'idle' || G.phase === 'over') return;
  if (!confirm('Vols sortir del joc? Aquesta partida no comptarà.')) return;
  G.gen++; G.phase = 'idle'; prevPt = null;
  document.getAnimations?.().forEach((a) => { if ($('board').contains(a.effect?.target)) a.cancel(); });
  $('ball').classList.add('hidden'); inkReset();
  show('intro'); toast('Partida descartada');
};
$('againBtn').onclick = startGame;
let rT = 0;
addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { if (!$('game').classList.contains('hidden')) relayout(); }, 120); });

(async function init() {
  try {
    team = await loadTeam();
    const { data } = await sb.from('roster').select('name, number').eq('team_id', team.id).eq('active', true).order('number');
    roster = data || [];
    paintWho();
    $('miniRank').innerHTML = rankRows((await loadRank('week', 5)));
    if (!roster.length) $('playBtn').disabled = true;
  } catch (e) { console.error(e); toast('Error de connexió'); }
})();
