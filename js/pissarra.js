/* ============================================================
   LA PISSARRA DEL PAU — joc de memòria amb les jugadores de l'equip
   Es dibuixa una jugada (passades entre samarretes) i s'ha de repetir.
   ============================================================ */
import { sb, teamSlug, loadTeam, esc, toast } from './common.js?v=17';
import { applyXmas } from './xmas.js?v=17';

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
  const svg = document.querySelector('.gp-court');
  const blue = '#2457C5';
  const wob = (d) => `<path d="${d}" fill="none" stroke="${blue}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>`;
  svg.innerHTML = [
    wob('M30,40 L970,42'),                                   // línia de fons
    wob('M385,40 L383,300 L617,302 L615,42'),                // zona
    wob('M383,300 C390,420 610,420 617,302'),                // cercle de tir lliure
    wob('M383,300 C390,190 610,190 617,302'),
    wob('M110,42 L112,150 C190,520 810,520 888,150 L890,42'),// línia de 3
    wob('M28,600 L972,598'),                                 // mig camp
    wob('M380,598 C390,500 610,500 620,598'),
    `<path d="M455,70 L545,70" stroke="#333" stroke-width="7" stroke-linecap="round" opacity=".55"/>`,
    `<ellipse cx="500" cy="96" rx="26" ry="16" fill="none" stroke="#E0631A" stroke-width="5" opacity=".75"/>`,
  ].join('');
}

/* ---------- Samarretes ---------- */
const SLOTS = [[14, 24], [36, 30], [64, 30], [86, 24], [22, 56], [50, 52], [78, 56], [12, 84], [36, 84], [64, 84], [88, 84]];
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
  const slots = shuffle(SLOTS.slice()).slice(0, players.length);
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
  s.el.style.transition = animate ? 'left .65s cubic-bezier(.5,0,.3,1.3), top .65s cubic-bezier(.5,0,.3,1.3)' : 'none';
  s.el.style.left = `${slot[0]}%`; s.el.style.top = `${slot[1]}%`;
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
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
const G = { gen: 0, round: 1, score: 0, lives: 3, seq: [], pos: 0, phase: 'idle', t0: 0, lastTap: 0, roundPts: 0, best: 0 };
function hud(msg) {
  $('hudRound').textContent = G.round; $('hudScore').textContent = G.score;
  $('hudLives').textContent = '❤️'.repeat(G.lives) + '🤍'.repeat(3 - G.lives);
  if (msg) $('hudMsg').innerHTML = msg;
}
function newSequence() {
  const n = G.round + 2, seq = [];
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
  const step = Math.max(420, 760 - G.round * 30);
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
  if (G.round >= 4) {
    hud('🔀 Les jugadores es mouen…');
    const slots = shuffle(SLOTS.slice()).slice(0, shirts.length);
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
function popScore(t) {
  const e = document.createElement('div'); e.className = 'gp-pop'; e.textContent = t; $('board').appendChild(e);
  e.animate([{ opacity: 0, transform: 'translate(-50%,0) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-30%) scale(1.15)', offset: .3 }, { opacity: 0, transform: 'translate(-50%,-120%) scale(1)' }], { duration: 1000, fill: 'forwards' }).finished.then(() => e.remove());
}
function show(id) { ['intro', 'game', 'over'].forEach((v) => $(v).classList.toggle('hidden', v !== id)); }

async function startGame() {
  if (!roster.length) { toast('Encara no hi ha la plantilla de l\'equip'); return; }
  if (!player && !(await register())) return;
  G.gen++;
  Object.assign(G, { round: 1, score: 0, lives: 3, t0: performance.now() });
  show('game');
  drawCourt();
  placeShirts(shuffle(roster.slice()).slice(0, SLOTS.length));
  hud();
  await sleep(300);
  showRound();
}

async function gameOver() {
  G.phase = 'over';
  const rounds = G.round - 1;
  $('finalScore').textContent = G.score;
  $('finalInfo').innerHTML = `Has completat <b>${rounds}</b> ${rounds === 1 ? 'ronda' : 'rondes'} · jugada més llarga: <b>${Math.max(0, rounds + 2)}</b> passades`;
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
    w.innerHTML = `<label class="field"><span>El teu sobrenom per al rànquing</span><input id="nick" class="input" maxlength="20" placeholder="Ex: Pare de la Júlia, Iaia Rosa…" autocomplete="nickname"></label>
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
$('quitBtn').onclick = () => {
  if (G.phase === 'idle' || G.phase === 'over') return;
  if (!confirm('Vols sortir del joc? Aquesta partida no comptarà.')) return;
  G.gen++; G.phase = 'idle'; prevPt = null;
  document.getAnimations?.().forEach((a) => { if ($('board').contains(a.effect?.target)) a.cancel(); });
  $('ball').classList.add('hidden'); inkReset();
  show('intro'); toast('Partida descartada');
};
$('againBtn').onclick = startGame;
addEventListener('resize', () => { if (G.phase === 'input' || G.phase === 'show') inkReset(); });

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
