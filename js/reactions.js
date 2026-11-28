/* ============================================================
   Reaccions: GIFs (de GIPHY) i missatges ràpids que l'administrador
   envia i que surten a la pantalla de tots els pares alhora.
   ============================================================ */
import { sb, esc, toast } from './common.js?v=12';
import { GIPHY_KEY } from './config.js?v=12';

/* ---------- Pantalla dels pares: mostrar una reacció ---------- */
let current = null;
export function showReaction(r) {
  if (!r || !r.kind) return;
  current?.remove();
  const el = document.createElement('div');
  el.className = `rx-show rx-${r.kind}`;
  if (r.kind === 'gif') {
    el.innerHTML = `<div class="rx-card">
        <img alt="" src="${esc(r.url)}" onerror="if(!this.dataset.f){this.dataset.f=1;this.src=this.src.replace(/\\.webp$/,'.gif')}">
        ${r.text ? `<div class="rx-caption">${esc(r.text)}</div>` : ''}
        <div class="rx-giphy">GIPHY</div>
      </div>`;
  } else {
    const txt = `${r.emoji ? r.emoji + ' ' : ''}${r.text || ''}`.trim();
    const m = txt.match(/^(\p{Extended_Pictographic}[\u{FE0F}\u{200D}\p{Extended_Pictographic}]*)\s*(.*)$/u);
    el.innerHTML = `<div class="rx-card">${m ? `<div class="rx-emoji">${esc(m[1])}</div><div class="rx-text">${esc(m[2])}</div>` : `<div class="rx-text">${esc(txt)}</div>`}</div>`;
  }
  document.body.appendChild(el);
  current = el;
  const close = () => { if (!el.isConnected) return; el.classList.add('out'); setTimeout(() => el.remove(), 350); };
  el.addEventListener('click', close);
  setTimeout(close, r.kind === 'gif' ? 5200 : 3600);
}

/* ---------- Administrador: panell de reaccions ---------- */
const QUICK = ['mr bean', 'celebration', 'basketball', 'dunk', 'dance', 'applause', 'nervous', 'omg', 'yes', 'defense', 'christmas', 'minions'];
const EMOJIS = ['🛡️', '💪', '🔥', '👏', '🏀', '⭐', '🧸', '😮‍💨', '🎄', '💚'];

export function openReactionPanel({ team, teamSlug, rpc, getMatch }) {
  document.querySelector('.rx-panel')?.remove();
  const el = document.createElement('div');
  el.className = 'modal rx-panel';
  el.innerHTML = `<div class="modal-card rx-sheet">
      <div class="rx-head">
        <h3>😂 Reaccions <small>ho veuran tots els mòbils</small></h3>
        <button class="icon-btn rx-x" aria-label="Tancar">✕</button>
      </div>
      <div class="rx-tabs" role="tablist">
        <button data-tab="fav" class="on">⭐ Preferits</button>
        <button data-tab="search">🔍 Cercar GIF</button>
        <button data-tab="msg">💬 Missatges</button>
      </div>
      <div class="rx-body"></div>
    </div>`;
  document.body.appendChild(el);
  const body = el.querySelector('.rx-body');
  const close = () => el.remove();
  el.querySelector('.rx-x').onclick = close;
  el.addEventListener('click', (e) => { if (e.target === el) close(); });

  let favs = [];
  let editing = false;
  let lastQuery = '';
  let lastResults = [];

  async function loadFavs() {
    const { data } = await sb.from('reaction_favorites').select('*').eq('team_id', team.id).order('position');
    favs = data || [];
  }

  async function send(reaction, label) {
    const m = getMatch();
    if (!m || m.status !== 'live') { toast('Obre un partit en joc per enviar reaccions'); return; }
    try {
      await rpc('admin_react', { p_match_id: m.id, p_reaction: reaction });
      toast(`📣 Enviat a tothom${label ? ': ' + label : ''}`);
      close();
    } catch (e) { /* rpc ja mostra l'error (p. ex. massa ràpid) */ }
  }

  async function addFav(fav) {
    try {
      await rpc('admin_add_favorite', { p_team_slug: teamSlug, p_fav: fav });
      await loadFavs();
      toast('⭐ Afegit als preferits');
    } catch (e) { /* ja s'ha avisat */ }
  }
  async function removeFav(id) {
    try { await rpc('admin_remove_favorite', { p_team_slug: teamSlug, p_fav_id: id }); await loadFavs(); paint('fav'); } catch (e) { /* */ }
  }

  const gifFromGiphy = (g) => ({ kind: 'gif', id: g.id, url: `https://media.giphy.com/media/${g.id}/200.webp`, preview: `https://media.giphy.com/media/${g.id}/100.webp`, title: (g.title || '').slice(0, 80) });
  const tile = (src, title, attrs, extra = '') => `<div class="rx-tile" ${attrs}><img loading="lazy" alt="${esc(title)}" src="${esc(src)}" onerror="if(!this.dataset.f){this.dataset.f=1;this.src=this.src.replace(/\\.webp$/,'.gif')}">${title ? `<span>${esc(title)}</span>` : ''}${extra}</div>`;

  function paint(tab) {
    el.querySelectorAll('.rx-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    if (tab === 'fav') {
      const gifs = favs.filter((f) => f.kind === 'gif');
      body.innerHTML = `<div class="rx-tools"><span class="rx-hint">Toca un GIF per enviar-lo</span>
          <button class="btn secondary rx-edit">${editing ? '✓ Fet' : '✏️ Editar'}</button></div>
        <div class="rx-grid">${gifs.map((f) => tile(f.preview_url || f.url, f.title, `data-fav="${f.id}"`, editing ? `<button class="rx-del" data-del="${f.id}" aria-label="Treure">✕</button>` : '')).join('') || '<p class="rx-hint">Encara no hi ha preferits. Busca\'n a «Cercar GIF» i toca ☆ per guardar-los.</p>'}</div>`;
      body.querySelector('.rx-edit').onclick = () => { editing = !editing; paint('fav'); };
      body.querySelectorAll('[data-del]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); removeFav(b.dataset.del); });
      body.querySelectorAll('[data-fav]').forEach((t) => t.onclick = () => {
        if (editing) return;
        const f = favs.find((x) => x.id === t.dataset.fav);
        send({ kind: 'gif', id: f.giphy_id, url: f.url }, f.title);
      });
    } else if (tab === 'search') {
      body.innerHTML = `<form class="rx-search"><input class="input" type="search" placeholder="Busca en anglès: mr bean, celebration, dunk…" value="${esc(lastQuery)}" enterkeyhint="search"><button class="btn">Cercar</button></form>
        <div class="rx-chips">${QUICK.map((q) => `<button data-q="${q}">${q}</button>`).join('')}</div>
        <div class="rx-grid rx-results"></div>
        <div class="rx-powered">Powered by GIPHY</div>`;
      const form = body.querySelector('form'), input = form.querySelector('input'), grid = body.querySelector('.rx-results');
      const renderResults = () => {
        grid.innerHTML = lastResults.map((g, i) => tile(`https://media.giphy.com/media/${g.id}/100.webp`, '', `data-i="${i}"`,
          `<button class="rx-star" data-star="${i}" aria-label="Afegir als preferits">${favs.some((f) => f.giphy_id === g.id) ? '★' : '☆'}</button>`)).join('')
          || (lastQuery ? '<p class="rx-hint">No s\'ha trobat res. Prova una altra paraula (millor en anglès).</p>' : '');
        grid.querySelectorAll('[data-i]').forEach((t) => t.onclick = () => { const g = gifFromGiphy(lastResults[+t.dataset.i]); send(g, ''); });
        grid.querySelectorAll('[data-star]').forEach((b) => b.onclick = async (e) => {
          e.stopPropagation();
          const g = lastResults[+b.dataset.star];
          if (favs.some((f) => f.giphy_id === g.id)) { toast('Ja és als preferits'); return; }
          b.textContent = '★';
          const f = gifFromGiphy(g);
          await addFav({ ...f, title: f.title.replace(/ GIF.*$/i, '').slice(0, 40) });
        });
      };
      const search = async (q) => {
        lastQuery = q.trim(); input.value = lastQuery;
        if (!lastQuery) return;
        grid.innerHTML = '<p class="rx-hint">Buscant…</p>';
        try {
          const r = await fetch(`https://api.giphy.com/v1/gifs/search?api_key=${GIPHY_KEY}&q=${encodeURIComponent(lastQuery)}&limit=30&rating=g&lang=en`);
          lastResults = (await r.json()).data || [];
        } catch (e) { lastResults = []; toast('No s\'ha pogut connectar amb GIPHY'); }
        renderResults();
      };
      form.onsubmit = (e) => { e.preventDefault(); search(input.value); };
      body.querySelectorAll('[data-q]').forEach((b) => b.onclick = () => search(b.dataset.q));
      renderResults();
      if (!lastQuery) setTimeout(() => input.focus(), 50);
    } else {
      const texts = favs.filter((f) => f.kind === 'text');
      body.innerHTML = `<div class="rx-msgs">${texts.map((f) => `<button class="rx-msg" data-t="${f.id}">${esc(f.text)}${editing ? `<i class="rx-del" data-del="${f.id}">✕</i>` : ''}</button>`).join('')}</div>
        <div class="rx-tools"><span class="rx-hint">Toca un missatge per enviar-lo</span><button class="btn secondary rx-edit">${editing ? '✓ Fet' : '✏️ Editar'}</button></div>
        <div class="rx-custom">
          <div class="rx-emojis">${EMOJIS.map((e, i) => `<button data-e="${e}" class="${i === 0 ? 'on' : ''}">${e}</button>`).join('')}</div>
          <div class="rx-row"><input class="input" maxlength="30" placeholder="Escriu un missatge (p. ex. A PER ELLES!)"><button class="btn rx-send">Enviar</button><button class="btn secondary rx-save" title="Guardar com a preferit">☆</button></div>
        </div>`;
      let emoji = EMOJIS[0];
      body.querySelectorAll('[data-e]').forEach((b) => b.onclick = () => { emoji = b.dataset.e; body.querySelectorAll('[data-e]').forEach((x) => x.classList.toggle('on', x === b)); });
      body.querySelector('.rx-edit').onclick = () => { editing = !editing; paint('msg'); };
      body.querySelectorAll('[data-del]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); removeFav(b.dataset.del).then(() => paint('msg')); });
      body.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { if (editing) return; const f = favs.find((x) => x.id === b.dataset.t); send({ kind: 'text', text: f.text }, f.text); });
      const inp = body.querySelector('.rx-custom input');
      body.querySelector('.rx-send').onclick = () => { const t = inp.value.trim().toUpperCase(); if (!t) { inp.focus(); return; } send({ kind: 'text', emoji, text: t }, `${emoji} ${t}`); };
      body.querySelector('.rx-save').onclick = async () => { const t = inp.value.trim().toUpperCase(); if (!t) { inp.focus(); return; } await addFav({ kind: 'text', emoji, text: t }); paint('msg'); };
    }
  }

  el.querySelectorAll('.rx-tabs button').forEach((b) => b.onclick = () => { editing = false; paint(b.dataset.tab); });
  body.innerHTML = '<p class="rx-hint">Carregant…</p>';
  loadFavs().then(() => paint('fav'));
}
