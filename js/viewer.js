import {
  sb, loadTeam, syncServerClock, serverNow, remainingMs, fmtClock, ordinal, fmtDate, esc, sides,
  keepAwake, goFullscreen, toggleFullscreen, canFullscreen, setupFullscreenButton, toast, outcome,
  watchViewers, viewersText,
} from './common.js?v=18';
import { showFinalEffect } from './effects.js?v=19';
import { play as playMascot, createDetector, EVENT_NAMES, load3D, clips3D, previewClip } from './mascot.js?v=19';
import { applyXmas } from './xmas.js?v=18';
import { showReaction } from './reactions.js?v=18';

applyXmas();
const detector = createDetector();
const DEMO = new URLSearchParams(location.search).has('demo');

const $ = (id) => document.getElementById(id);
document.addEventListener('click', (e) => { if (e.target.closest('[data-portrait-ok]')) document.body.classList.add('portrait-ok'); });
let team = null;
let match = null;
let lastClockText = '';

/* ---------- Inici ---------- */
$('startBtn').addEventListener('click', enter);
setupFullscreenButton($('fsBtn'));

function enter() {
  $('start').classList.add('hidden');
  keepAwake();
  if (matchMedia('(pointer: coarse)').matches) goFullscreen();
}

/* ---------- Dades ---------- */
async function fetchLatest() {
  const { data, error } = await sb.from('matches').select('*')
    .eq('team_id', team.id).order('created_at', { ascending: false }).limit(1);
  if (error) { console.error(error); return; }
  setMatch(data[0] || null, { silent: true });
}

function setMatch(m, { silent = false } = {}) {
  const prev = match;
  match = m;
  if (!prev || !m || prev.id !== m.id) detector.reset();
  if (!silent && prev && m && prev.id === m.id) {
    if ((m.reaction_seq || 0) > (prev.reaction_seq || 0) && m.reaction_at && serverNow() - Date.parse(m.reaction_at) < 10000) showReaction(m.reaction);
    if (prev.status === 'live' && m.status === 'finished') setTimeout(() => showFinalEffect(m, team.name), 300);
    else if (m.status === 'live') {
      const ev = detector.onChange(prev, m);
      if (ev) playMascot(ev, `${m.id}|${m.score_us}-${m.score_them}|${m.current_period}`);
    }
  }
  render(prev);
}

/* ---------- Pintar ---------- */
const todayISO = () => new Date().toLocaleDateString('sv-SE'); // AAAA-MM-DD local

function render(prev) {
  // Un partit acabat d'un altre dia ja no es mostra com a marcador
  if (!match || (match.status === 'finished' && match.match_date < todayISO())) {
    $('board').classList.add('hidden');
    $('empty').classList.remove('hidden');
    lastFinishedInfo();
    return;
  }
  $('empty').classList.add('hidden');
  $('board').classList.remove('hidden');

  const m = match;
  const [L, R] = sides(m, team);
  paintTeam($('teamL'), L, m.is_home ? 'Local' : 'Local', prev);
  paintTeam($('teamR'), R, 'Visitant', prev);

  $('period').textContent = ordinal(m.current_period);
  $('liveLabel').classList.toggle('hidden', m.status !== 'live');

  // Parcials per quart
  const ps = Array.isArray(m.period_scores) ? m.period_scores : [];
  $('quarters').innerHTML = ps.slice(0, m.num_periods).map((q, i) => {
    const played = i + 1 <= m.current_period || m.status === 'finished';
    const usFirst = m.is_home;
    const a = usFirst ? `<span class="u">${q.us}</span>` : q.them;
    const b = usFirst ? q.them : `<span class="u">${q.us}</span>`;
    return `<div class="q ${i + 1 === m.current_period && m.status === 'live' ? 'cur' : ''}"><b>${ordinal(i + 1)}</b>${played ? `${a}-${b}` : '–'}</div>`;
  }).join('');

  const where = [m.location, fmtDate(m.match_date, { day: 'numeric', month: 'short' })].filter(Boolean);
  $('meta').innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"/></svg><span>${esc(where.join(' · '))}</span>`;
  document.title = `${document.body.querySelector('.env-tag') ? '🧪 ' : ''}${L.short} ${L.score}–${R.score} ${R.short} · Marcador`;
  lastClockText = '';
  tick();
}

function paintTeam(el, side, tag, prev) {
  el.classList.toggle('us', side.isUs);
  el.classList.toggle('them', !side.isUs);
  el.querySelector('[data-name]').textContent = side.isUs ? 'Balmes' : side.name;
  el.querySelector('[data-name]').title = side.name;
  el.querySelector('[data-tag]').textContent = tag;
  const sc = el.querySelector('[data-score]');
  if (sc.textContent !== String(side.score)) {
    sc.textContent = side.score;
    if (prev) { sc.classList.remove('bump'); void sc.offsetWidth; sc.classList.add('bump'); }
  }
}

function tick() {
  if (!match || $('board').classList.contains('hidden')) return;
  const clock = $('clock'), label = $('clockLabel');
  if (match.status === 'finished') {
    if (lastClockText !== 'FINAL') {
      clock.textContent = 'FINAL'; clock.className = 'clock-box final';
      label.textContent = { win: 'Hem guanyat! 🏆', loss: 'Bon partit! 💙', tie: 'Empat' }[outcome(match)];
      label.className = 'clock-label';
      lastClockText = 'FINAL';
    }
    return;
  }
  const ms = remainingMs(match);
  const tense = detector.onTick(match, ms);
  if (tense) playMascot(tense, `${match.id}|${match.score_us}-${match.score_them}|t${Math.floor(ms / 15000)}`);
  const txt = fmtClock(ms);
  if (txt !== lastClockText) {
    clock.textContent = txt;
    lastClockText = txt;
  }
  clock.className = 'clock-box' + (ms <= 0 ? ' zero' : match.clock_running ? ' running' : '');
  const lbl = ms <= 0 ? 'Final del quart' : match.clock_running ? ' ' : 'Temps aturat';
  if (label.textContent !== lbl) label.textContent = lbl;
  label.className = 'clock-label' + (!match.clock_running && ms > 0 ? ' paused' : '');
}
(function loop() { tick(); requestAnimationFrame(loop); })();

/* ---------- Persones connectades ---------- */
let viewers = 0;
function paintViewers(n) {
  const chip = $('viewersChip'); if (!chip) return;
  const up = n > viewers; viewers = n;
  chip.querySelector('b').textContent = n;
  chip.classList.toggle('hidden', n < 1);
  if (up) chip.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 350 });
}
$('viewersChip')?.addEventListener('click', (e) => { e.stopPropagation(); toast(`👀 ${viewersText(viewers)}`, 2800); });

/* ---------- Menú de jocs ---------- */
$('gamesBtn')?.addEventListener('click', () => $('gamesMenu').classList.remove('hidden'));
$('gamesClose')?.addEventListener('click', () => $('gamesMenu').classList.add('hidden'));
$('gamesMenu')?.addEventListener('click', (e) => { if (e.target === $('gamesMenu')) $('gamesMenu').classList.add('hidden'); });

/* ---------- Temps real ---------- */
function subscribe() {
  sb.channel(`matches-${team.id}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'matches', filter: `team_id=eq.${team.id}` }, (p) => {
      if (p.eventType === 'DELETE') { if (match && p.old.id === match.id) fetchLatest(); return; }
      const n = p.new;
      if (!match || n.id === match.id || Date.parse(n.created_at) >= Date.parse(match.created_at)) setMatch(n);
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') fetchLatest();
    });
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && team && !DEMO) { syncServerClock(); fetchLatest(); }
});
setInterval(() => team && !DEMO && document.visibilityState === 'visible' && fetchLatest(), 30000);

async function lastFinishedInfo() {
  const { data } = await sb.from('matches').select('*').eq('team_id', team.id)
    .eq('status', 'finished').order('match_date', { ascending: false }).limit(1);
  const m = data?.[0];
  if (m) {
    $('lastMatch').innerHTML = `<div class="last"><div class="section-title" style="margin:0 0 6px">Últim partit</div>
      <b>Balmes ${m.score_us} – ${m.score_them} ${esc(m.opponent)}</b><div class="mc-sub">${fmtDate(m.match_date)}</div></div>`;
  }
}

(async function init() {
  try {
    team = await loadTeam();
    if (!team) { document.body.innerHTML = '<div class="empty"><h2>Equip no trobat</h2></div>'; return; }
    if (DEMO) { load3D(); startDemo(); return; }
    setTimeout(load3D, 1500);
    await syncServerClock();
    await fetchLatest();
    subscribe();
    watchViewers(team.id, { track: true, onCount: paintViewers });
  } catch (e) {
    console.error(e);
    toast('Error de connexió. Torna-ho a provar.', 4000);
  }
})();

/* ============================================================
   Mode demostració (?demo): per provar les animacions sense partit
   ============================================================ */
function startDemo() {
  const now = new Date().toISOString();
  const base = {
    id: 'demo', team_id: team.id, opponent: 'Escola Rival', is_home: true, location: 'Pavelló', match_date: todayISO(),
    num_periods: 4, period_seconds: 600, current_period: 1, score_us: 10, score_them: 10,
    period_scores: [{ us: 10, them: 10 }, { us: 0, them: 0 }, { us: 0, them: 0 }, { us: 0, them: 0 }],
    clock_running: true, clock_remaining_ms: 480000, clock_updated_at: now, status: 'live', sound_seq: 0, created_at: now,
  };
  setMatch(base, { silent: true });
  const add = (side, pts) => {
    const k = side === 'us' ? 'score_us' : 'score_them';
    setMatch({ ...match, [k]: match[k] + pts, clock_updated_at: new Date().toISOString(), clock_remaining_ms: remainingMs(match) });
  };
  const panel = document.createElement('div');
  panel.className = 'demo-panel';
  panel.innerHTML = `
    <button class="demo-toggle">🧸 Demo</button>
    <div class="demo-body">
      <b>Simula el partit</b>
      <div class="demo-row">
        <button data-a="us1">Balmes +1</button><button data-a="us2">Balmes +2</button><button data-a="us3">Balmes +3</button>
        <button data-a="them2">Rival +2</button><button data-a="them3">Rival +3</button>
      </div>
      <div class="demo-row"><button data-a="last">Últim quart ajustat</button><button data-a="reset">Reiniciar 10–10</button></div>
      <b>Animacions directes</b>
      <div class="demo-row">${Object.entries(EVENT_NAMES).map(([k, v]) => `<button data-ev="${k}">${v}</button>`).join('')}</div>
      <div class="demo-row"><button data-shot="1">🏀 Tir a cistella</button></div>
      <b>Reaccions de l'administrador</b>
      <div class="demo-row"><button data-rx="gif">GIF Mr. Bean</button><button data-rx="text">Missatge</button></div>
      <b>Ós 3D: totes les animacions</b>
      <div class="demo-row demo-clips"><span class="rx-hint">Carregant l'ós 3D…</span></div>
      <b>Final de partit</b>
      <div class="demo-row"><button data-fin="win">Guanyem</button><button data-fin="loss">Perdem</button><button data-fin="tie">Empat</button></div>
    </div>`;
  document.body.appendChild(panel);
  panel.querySelector('.demo-toggle').onclick = () => panel.classList.toggle('open');
  load3D().then((ok) => {
    panel.querySelector('.demo-clips').innerHTML = ok
      ? clips3D().map((c) => `<button data-clip="${c}">${c}</button>`).join('')
      : '<span class="rx-hint">Aquest dispositiu no pot mostrar el 3D: es fa servir l\'ós 2D.</span>';
  });
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.classList.contains('demo-toggle')) return;
    const a = b.dataset.a;
    if (a === 'us1') add('us', 1); if (a === 'us2') add('us', 2); if (a === 'us3') add('us', 3);
    if (a === 'them2') add('them', 2); if (a === 'them3') add('them', 3);
    if (a === 'last') setMatch({ ...match, current_period: match.num_periods, score_them: match.score_us + 1, clock_remaining_ms: 100000, clock_updated_at: new Date().toISOString() }, { silent: true });
    if (a === 'reset') { detector.reset(); setMatch({ ...base, clock_updated_at: new Date().toISOString() }, { silent: true }); }
    if (b.dataset.rx === 'gif') showReaction({ kind: 'gif', url: 'https://media.giphy.com/media/kfRlTZDvhLCPvOEey8/200.webp' });
    if (b.dataset.rx === 'text') showReaction({ kind: 'text', text: '🛡️ DEFENSA!' });
    if (b.dataset.clip) previewClip(b.dataset.clip);
    if (b.dataset.shot) playMascot('two', Math.random() * 1e9, { prop: 'ball' });
    if (b.dataset.ev) playMascot(b.dataset.ev, Math.random() * 1e9);
    if (b.dataset.fin) {
      const f = { win: [42, 38], loss: [36, 40], tie: [40, 40] }[b.dataset.fin];
      showFinalEffect({ ...match, score_us: f[0], score_them: f[1], status: 'finished' }, team.name);
    }
  });
  $('start').classList.add('hidden');
}
