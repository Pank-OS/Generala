(() => {
  'use strict';

  const STORAGE_KEY = 'generala_state_v2';
  const MIN_PLAYERS = 2;
  const MAX_PLAYERS = 10;

  const qs = (sel, ctx = document) => ctx.querySelector(sel);
  const qsa = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  /* ---------- Estado ---------- */
  // players: [{id, name, color}]  ·  scores: {playerId: {categoryIndex: number|'X'}}
  // Los puntajes se guardan por id de jugador, no por posición: borrar un jugador
  // ya no le deja los puntajes al que ocupe su lugar después.
  let state = loadState();

  function defaultState() {
    return { v: 2, lang: 'es', seq: 0, players: [], scores: {}, turnId: null, started: false };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return Object.assign(defaultState(), JSON.parse(raw));
    } catch (e) { /* estado corrupto: se descarta y se arranca limpio */ }
    return migrateV1() || defaultState();
  }

  // Rescata una partida guardada con el formato viejo (claves generala_*, puntajes por índice).
  function migrateV1() {
    try {
      const oldPlayers = JSON.parse(localStorage.getItem('generala_players') || 'null');
      if (!Array.isArray(oldPlayers) || oldPlayers.length === 0) return null;

      const st = defaultState();
      st.lang = localStorage.getItem('generala_lang') || 'es';
      st.players = oldPlayers.map(p => ({
        id: 'p' + (++st.seq),
        name: p.name || '',
        color: p.color || 'red'
      }));

      const oldScores = JSON.parse(localStorage.getItem('generala_scores') || '{}');
      const catCount = CATEGORIES[st.lang].length;
      Object.entries(oldScores).forEach(([k, val]) => {
        const [pidx, ridx] = k.split('-').map(Number);
        const player = st.players[pidx];
        // La fila `catCount` era el total calculado: se descarta, ahora se recalcula solo.
        if (!player || ridx >= catCount) return;
        if (val === 'X' || (typeof val === 'number' && val > 0)) {
          (st.scores[player.id] = st.scores[player.id] || {})[ridx] = val;
        }
      });

      const oldTurn = parseInt(localStorage.getItem('generala_turn') || '0', 10) || 0;
      st.turnId = (st.players[oldTurn] || st.players[0]).id;
      st.started = Object.keys(st.scores).length > 0;

      ['generala_lang', 'generala_players', 'generala_scores', 'generala_turn']
        .forEach(k => localStorage.removeItem(k));
      return st;
    } catch (e) {
      return null;
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* sin espacio o modo privado: la partida sigue en memoria */ }
  }

  function t(key, vars) {
    const dict = TRANSLATIONS[state.lang] || TRANSLATIONS.es;
    let str = dict[key] || TRANSLATIONS.es[key] || key;
    if (vars) Object.entries(vars).forEach(([k, v]) => { str = str.split('{' + k + '}').join(v); });
    return str;
  }

  const categories = () => CATEGORIES[state.lang] || CATEGORIES.es;
  const colorNames = () => COLOR_NAMES[state.lang] || COLOR_NAMES.es;
  const playerName = (p, i) => p.name.trim() || t('player_default', { n: (i != null ? i : state.players.indexOf(p)) + 1 });

  /* ---------- Puntajes válidos ---------- */
  // Números (0-5): el valor del dado por la cantidad de dados, de 1 a 5.
  // Figuras (6-10): armada o servida, según FIGURE_SCORES.
  function validScores(catIdx) {
    if (catIdx < 6) {
      const face = catIdx + 1;
      return [1, 2, 3, 4, 5].map(n => ({ score: face * n, label: null }));
    }
    return FIGURE_SCORES[catIdx] || [];
  }

  const scoreOf = (playerId, catIdx) => {
    const row = state.scores[playerId];
    return row ? row[catIdx] : undefined;
  };

  function setScore(playerId, catIdx, value) {
    const row = state.scores[playerId] = state.scores[playerId] || {};
    if (value === undefined) delete row[catIdx];
    else row[catIdx] = value;
    if (Object.keys(row).length === 0) delete state.scores[playerId];
  }

  const totalOf = playerId => Object.values(state.scores[playerId] || {})
    .reduce((sum, v) => sum + (typeof v === 'number' ? v : 0), 0);

  // La partida termina cuando todos completaron las 11 categorías (anotadas o tachadas).
  const isComplete = () => state.players.length > 0 &&
    state.players.every(p => categories().every((_c, i) => scoreOf(p.id, i) !== undefined));

  /* ---------- Pantallas ---------- */
  qs('#app').innerHTML = `
    <section id="home" class="screen">
      <h1 id="welcomeLabel"></h1>
      <button class="btn-dark" id="btnStart"></button>
      <button class="btn-dark" id="btnLang"></button>
    </section>

    <section id="lang" class="screen">
      <h2 id="langTitle"></h2>
      <div id="langGrid" class="lang-grid"></div>
      <button class="btn-dark" id="btnLangBack"></button>
    </section>

    <section id="menu" class="screen">
      <h2 id="menuTitle"></h2>
      <div id="playersWrap" class="players-wrap"></div>
      <div class="row-buttons">
        <button class="btn-dark" id="btnAdd" aria-label="+">+</button>
        <button class="btn-dark" id="btnRemove" aria-label="-">−</button>
      </div>
      <button class="btn-dark" id="btnNew"></button>
      <button class="btn-dark" id="btnLoad"></button>
      <button class="btn-dark" id="btnMenuBack"></button>
    </section>

    <section id="score" class="screen">
      <h2 id="turnLabel"></h2>
      <div id="winnerBanner" class="winner-banner" hidden></div>
      <div id="scoreScroll" class="score-scroll"><div id="scoreGrid" class="score-grid"></div></div>
      <button class="btn-dark" id="btnScoreBack"></button>
    </section>

    <div id="modal" class="modal" hidden>
      <div class="modal-box" role="dialog" aria-modal="true">
        <h3 id="modalTitle"></h3>
        <div id="modalButtons" class="modal-buttons"></div>
      </div>
    </div>
  `;

  function goto(screen) {
    qsa('.screen').forEach(s => s.classList.toggle('active', s.id === screen));
    if (screen === 'menu') renderPlayerRows();
    if (screen === 'score') renderScoreBoard();
  }

  /* ---------- Modal genérico ---------- */
  // Reemplaza a prompt()/alert()/confirm(): mismo diálogo para puntajes, avisos y confirmaciones.
  let closeModal = null;

  function modal(title, buttons) {
    return new Promise(resolve => {
      const box = qs('#modal');
      qs('#modalTitle').textContent = title;
      const wrap = qs('#modalButtons');
      wrap.innerHTML = '';

      closeModal = value => {
        box.hidden = true;
        closeModal = null;
        document.removeEventListener('keydown', onKey);
        resolve(value);
      };

      buttons.forEach(b => {
        const btn = document.createElement('button');
        btn.className = 'btn-dark ' + (b.cls || '');
        btn.textContent = b.label;
        if (b.color) btn.style.borderBottom = '4px solid ' + b.color;
        btn.onclick = () => closeModal(b.value);
        wrap.appendChild(btn);
      });

      const onKey = e => { if (e.key === 'Escape') closeModal(undefined); };
      document.addEventListener('keydown', onKey);
      box.onclick = e => { if (e.target === box) closeModal(undefined); };
      box.hidden = false;
      const first = wrap.querySelector('button');
      if (first) first.focus();
    });
  }

  const notify = msg => modal(msg, [{ label: t('confirm'), value: true }]);
  const confirmBox = msg => modal(msg, [
    { label: t('yes'), value: true },
    { label: t('no'), value: false, cls: 'btn-soft' }
  ]).then(v => v === true);

  /* ---------- Jugadores ---------- */
  function renderPlayerRows() {
    while (state.players.length < MIN_PLAYERS) addPlayerSilent();
    const wrap = qs('#playersWrap');
    wrap.innerHTML = '';
    state.players.forEach((p, idx) => wrap.appendChild(playerRow(p, idx)));
    save();
  }

  function playerRow(player, idx) {
    const row = document.createElement('div');
    row.className = 'player-row';

    const chip = document.createElement('span');
    chip.className = 'color-chip';
    chip.style.background = player.color;

    const inp = document.createElement('input');
    inp.placeholder = t('player_name_hint');
    inp.value = player.name;
    inp.maxLength = 20;
    inp.setAttribute('aria-label', t('player_name_hint') + ' ' + (idx + 1));
    inp.oninput = e => { player.name = e.target.value; save(); };

    const sel = document.createElement('select');
    sel.setAttribute('aria-label', t('select_color'));
    Object.entries(colorNames()).forEach(([key, label]) => {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = label;
      sel.appendChild(opt);
    });
    sel.value = player.color;
    sel.onchange = e => { player.color = e.target.value; chip.style.background = e.target.value; save(); };

    row.append(chip, inp, sel);
    return row;
  }

  function addPlayerSilent() {
    const used = new Set(state.players.map(p => p.color));
    const palette = Object.keys(colorNames());
    state.players.push({
      id: 'p' + (++state.seq),
      name: '',
      color: palette.find(c => !used.has(c)) || palette[state.players.length % palette.length]
    });
  }

  async function addPlayer() {
    if (state.players.length >= MAX_PLAYERS) return notify(t('max_players'));
    addPlayerSilent();
    renderPlayerRows();
  }

  async function removePlayer() {
    if (state.players.length <= MIN_PLAYERS) return notify(t('min_players'));
    const gone = state.players.pop();
    delete state.scores[gone.id];          // sin puntajes huérfanos
    if (state.turnId === gone.id) advanceTurn(true);
    renderPlayerRows();
  }

  /* ---------- Turnos ---------- */
  function currentPlayer() {
    return state.players.find(p => p.id === state.turnId) || state.players[0] || null;
  }

  function advanceTurn(fromRemoved) {
    if (state.players.length === 0) { state.turnId = null; return; }
    if (fromRemoved || !currentPlayer()) { state.turnId = state.players[0].id; return; }
    const idx = state.players.findIndex(p => p.id === state.turnId);
    state.turnId = state.players[(idx + 1) % state.players.length].id;
  }

  /* ---------- Tablero ---------- */
  function renderScoreBoard() {
    const grid = qs('#scoreGrid');
    const cats = categories();
    grid.innerHTML = '';
    grid.style.gridTemplateColumns = `minmax(96px, 1.4fr) repeat(${state.players.length}, minmax(64px, 1fr))`;

    grid.appendChild(headerCell(t('category_header'), 'corner'));
    state.players.forEach((p, i) => {
      const cell = headerCell(playerName(p, i), 'player-head');
      cell.style.borderBottom = '4px solid ' + p.color;
      if (p.id === state.turnId) cell.classList.add('is-turn');
      grid.appendChild(cell);
    });

    cats.forEach((cat, ridx) => {
      grid.appendChild(headerCell(cat, 'cat-head'));
      state.players.forEach(p => grid.appendChild(scoreCell(p, ridx)));
    });

    grid.appendChild(headerCell(t('total'), 'cat-head total-head'));
    state.players.forEach(p => {
      const cell = document.createElement('div');
      cell.className = 'cell total-cell';
      cell.textContent = totalOf(p.id);
      grid.appendChild(cell);
    });

    renderTurnLabel();
  }

  function headerCell(text, cls) {
    const div = document.createElement('div');
    div.className = 'cell head ' + (cls || '');
    div.textContent = text;
    return div;
  }

  function scoreCell(player, catIdx) {
    const value = scoreOf(player.id, catIdx);
    const btn = document.createElement('button');
    btn.className = 'cell score-btn';
    if (value === undefined) {
      btn.textContent = '·';
      btn.classList.add('is-empty');
    } else if (value === 'X') {
      btn.textContent = '✕';
      btn.classList.add('is-scratched');
    } else {
      btn.textContent = value;
    }
    btn.setAttribute('aria-label', `${playerName(player)} — ${categories()[catIdx]}`);
    btn.onclick = () => onScoreClick(player, catIdx);
    return btn;
  }

  function renderTurnLabel() {
    const label = qs('#turnLabel');
    const banner = qs('#winnerBanner');

    if (isComplete()) {
      const best = Math.max(...state.players.map(p => totalOf(p.id)));
      const winners = state.players.filter(p => totalOf(p.id) === best);
      banner.textContent = winners.length === 1
        ? t('winner_msg', { name: playerName(winners[0]), score: best })
        : t('tie_msg', { names: winners.map(p => playerName(p)).join(', '), score: best });
      banner.hidden = false;
      label.textContent = t('end_game');
    } else {
      banner.hidden = true;
      const p = currentPlayer();
      label.textContent = `${t('turn_of')} ${p ? playerName(p) : ''}`.trim();
    }
  }

  /* ---------- Anotar ---------- */
  async function onScoreClick(player, catIdx) {
    const current = currentPlayer();
    // Anotar fuera de turno se permite (para corregir), pero se avisa antes.
    if (current && player.id !== current.id) {
      const ok = await confirmBox(t('confirm_turn', {
        target: playerName(player), current: playerName(current)
      }));
      if (!ok) return;
    }

    const valid = validScores(catIdx);
    // La aclaración armada/servida solo aporta cuando hay más de una opción.
    const options = valid.map(o => ({
      label: o.label && valid.length > 1 ? `${o.score} · ${t(o.label)}` : String(o.score),
      value: o.score
    }));
    options.push({ label: t('scratch'), value: 'X', cls: 'btn-soft' });
    if (scoreOf(player.id, catIdx) !== undefined) {
      options.push({ label: t('clear_cell'), value: '__clear__', cls: 'btn-soft' });
    }
    options.push({ label: t('cancel'), value: undefined, cls: 'btn-soft' });

    const chosen = await modal(`${playerName(player)} — ${categories()[catIdx]}`, options);
    if (chosen === undefined) return;

    const wasEmpty = scoreOf(player.id, catIdx) === undefined;
    setScore(player.id, catIdx, chosen === '__clear__' ? undefined : chosen);
    state.started = true;
    // El turno solo avanza al completar una celda nueva del jugador en turno.
    if (wasEmpty && chosen !== '__clear__' && current && player.id === current.id) advanceTurn();
    save();
    renderScoreBoard();
  }

  /* ---------- Idioma ---------- */
  function applyLanguage() {
    document.documentElement.lang = state.lang;
    qs('#welcomeLabel').textContent = t('home_welcome');
    qs('#btnStart').textContent = t('home_title');
    qs('#btnLang').textContent = t('home_lang');
    qs('#langTitle').textContent = t('choose_language');
    qs('#menuTitle').textContent = t('welcome');
    qs('#btnNew').textContent = t('new_game');
    qs('#btnLoad').textContent = t('load_game');
    qsa('#btnLangBack, #btnMenuBack, #btnScoreBack').forEach(b => b.textContent = t('back_to_menu'));
  }

  const langGrid = qs('#langGrid');
  Object.keys(TRANSLATIONS).forEach(code => {
    const btn = document.createElement('button');
    btn.className = 'btn-dark';
    btn.textContent = code.toUpperCase();
    // Cambiar idioma ya no recarga la página: se repinta en el momento.
    btn.onclick = () => {
      state.lang = code;
      save();
      applyLanguage();
      goto('home');
    };
    langGrid.appendChild(btn);
  });

  /* ---------- Eventos ---------- */
  qs('#btnStart').onclick = () => goto('menu');
  qs('#btnLang').onclick = () => goto('lang');
  qs('#btnLangBack').onclick = () => goto('home');
  qs('#btnAdd').onclick = addPlayer;
  qs('#btnRemove').onclick = removePlayer;
  qs('#btnMenuBack').onclick = () => goto('home');
  qs('#btnScoreBack').onclick = () => goto('menu');

  qs('#btnNew').onclick = async () => {
    if (state.started && !await confirmBox(t('confirm_new_game'))) return;
    state.scores = {};
    state.started = false;
    state.turnId = state.players[0] ? state.players[0].id : null;
    save();
    goto('score');
  };

  qs('#btnLoad').onclick = () => {
    if (!state.started) return notify(t('no_saved_game'));
    goto('score');
  };

  /* ---------- Arranque ---------- */
  if (!currentPlayer() && state.players.length) state.turnId = state.players[0].id;
  applyLanguage();
  goto('home');
  save();
})();
