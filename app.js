(() => {
  'use strict';

  const STORAGE_KEY = 'generala_state_v2';
  const MIN_PLAYERS = 2;
  const MAX_PLAYERS = 10;
  const MAX_PLAYER_NAME_LENGTH = 16;

  const qs = (sel, ctx = document) => ctx.querySelector(sel);
  const qsa = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  /* ---------- Estado ---------- */
  // players: [{id, name, color}]  ·  scores: {playerId: {categoryIndex: number|'X'}}
  // Los puntajes se guardan por id de jugador, no por posición: borrar un jugador
  // ya no le deja los puntajes al que ocupe su lugar después.
  let state = loadState();

  function defaultState() {
    return { v: 2, lang: 'es', seq: 0, players: [], scores: {}, turnId: null, started: false, winnerShown: false, muted: false };
  }

  function normalizePlayerName(name) {
    return Array.from(String(name || '')).slice(0, MAX_PLAYER_NAME_LENGTH).join('');
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const loaded = Object.assign(defaultState(), JSON.parse(raw));
        loaded.players = Array.isArray(loaded.players)
          ? loaded.players.map(player => ({ ...player, name: normalizePlayerName(player && player.name) }))
          : [];
        return loaded;
      }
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
        name: normalizePlayerName(p.name),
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
  // En el tablero se usan las abreviaturas cuando la pantalla es angosta.
  const narrow = () => window.matchMedia('(max-width: 560px)').matches;
  const stackedScoreboard = () => window.matchMedia('(max-width: 900px)').matches;
  const boardCategories = () => narrow()
    ? (CATEGORIES_SHORT[state.lang] || CATEGORIES_SHORT.es)
    : categories();
  const colorNames = () => COLOR_NAMES[state.lang] || COLOR_NAMES.es;

  /* ---------- Colores de jugador ---------- */
  const normalizeColor = key =>
    PLAYER_COLORS[key] ? key : (LEGACY_COLORS[key] || 'navy');
  const hexOf = key => PLAYER_COLORS[normalizeColor(key)];

  // Texto blanco o negro según el brillo del fondo, para que siempre se lea.
  function textOn(hex) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16));
    return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#1a1a1a' : '#ffffff';
  }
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

  const isFull = playerId => categories().every((_c, i) => scoreOf(playerId, i) !== undefined);

  // La partida termina cuando todos los que siguen en carrera completaron las 11 categorías.
  const isComplete = () => state.players.length > 0 &&
    state.players.filter(p => !dead.has(p.id)).every(p => isFull(p.id));

  /* ---------- Auto-eliminación ---------- */
  // Máximo que se puede sacar en cada categoría: sirve para saber si un jugador
  // ya no llega al líder ni sacando lo mejor posible en todo lo que le queda.
  const maxPoints = catIdx => Math.max(...validScores(catIdx).map(o => o.score));

  const maxRemaining = playerId => categories()
    .reduce((sum, _c, i) => sum + (scoreOf(playerId, i) === undefined ? maxPoints(i) : 0), 0);

  let dead = new Set();

  // Queda eliminado quien, aun sacando el máximo en todo lo que le falta,
  // no alcanza al puntaje que ya tiene el líder.
  function recomputeDead() {
    dead = new Set();
    if (!state.started) return;
    const best = Math.max(...state.players.map(p => totalOf(p.id)));
    state.players.forEach(p => {
      if (totalOf(p.id) + maxRemaining(p.id) < best) dead.add(p.id);
    });
  }

  const alive = () => state.players.filter(p => !dead.has(p.id));

  /* ---------- Pantallas ---------- */
  qs('#app').innerHTML = `
    <section id="home" class="screen">
      <h1 id="welcomeLabel"></h1>
      <button class="btn-dark" id="btnStart"></button>
      <button class="btn-dark" id="btnLang"></button>
      <button class="btn-dark btn-soft" id="btnRules"></button>
      <button class="btn-dark btn-mute" id="btnMuteHome" type="button"></button>
    </section>

    <section id="lang" class="screen">
      <h2 id="langTitle"></h2>
      <div id="langGrid" class="lang-grid"></div>
      <button class="btn-dark" id="btnLangBack"></button>
    </section>

    <section id="rules" class="screen">
      <h2 id="rulesTitle"></h2>
      <div class="rules-content">
        <p id="rulesLead" class="rules-lead"></p>
        <section class="rules-section">
          <h3 id="rulesTurnTitle"></h3>
          <p id="rulesTurnText"></p>
        </section>
        <section class="rules-section">
          <h3 id="rulesCategoriesTitle"></h3>
          <ul class="rules-list">
            <li id="rulesNumbers"></li>
            <li id="rulesFigures"></li>
            <li id="rulesGenerala"></li>
          </ul>
        </section>
        <section class="rules-section">
          <h3 id="rulesMarkTitle"></h3>
          <p id="rulesMarkText"></p>
        </section>
        <section class="rules-section">
          <h3 id="rulesEndTitle"></h3>
          <p id="rulesEndText"></p>
        </section>
        <p id="rulesDiceNote" class="rules-note"></p>
      </div>
      <button class="btn-dark" id="btnRulesBack"></button>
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
      <button class="btn-dark btn-mute" id="btnMuteScore" type="button"></button>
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
    if (screen === 'score') {
      renderScoreBoard();
      maybeCelebrate();
    }
    updateMuteButtons();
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
        if (b.bg) { btn.style.background = b.bg; btn.style.color = textOn(b.bg); }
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
  function renderPlayerRows(scrollToLast = false) {
    while (state.players.length < MIN_PLAYERS) addPlayerSilent();
    const wrap = qs('#playersWrap');
    wrap.innerHTML = '';
    state.players.forEach((p, idx) => wrap.appendChild(playerRow(p, idx)));
    save();
    if (scrollToLast && wrap.lastElementChild) {
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      requestAnimationFrame(() => wrap.scrollTo({ top: wrap.scrollHeight, behavior }));
    }
  }

  function playerRow(player, idx) {
    const row = document.createElement('div');
    row.className = 'player-row';
    row.style.setProperty('--player-color', hexOf(player.color));

    const chip = document.createElement('span');
    chip.className = 'color-chip';
    chip.style.background = hexOf(player.color);

    const nameField = document.createElement('div');
    nameField.className = 'player-name-field';

    const nameMeta = document.createElement('div');
    nameMeta.className = 'player-field-meta';

    const playerLabel = document.createElement('span');
    playerLabel.className = 'player-label';
    playerLabel.textContent = t('player_default', { n: idx + 1 });

    const nameCount = document.createElement('span');
    nameCount.className = 'player-name-count';
    nameCount.id = `player-name-count-${player.id}`;
    nameCount.textContent = `${Array.from(player.name).length}/${MAX_PLAYER_NAME_LENGTH}`;

    const inp = document.createElement('input');
    inp.placeholder = t('player_name_hint');
    inp.value = normalizePlayerName(player.name);
    inp.maxLength = MAX_PLAYER_NAME_LENGTH;
    inp.setAttribute('aria-label', t('player_name_hint') + ' ' + (idx + 1));
    inp.setAttribute('aria-describedby', nameCount.id);
    inp.oninput = e => {
      player.name = normalizePlayerName(e.target.value);
      e.target.value = player.name;
      nameCount.textContent = `${Array.from(player.name).length}/${MAX_PLAYER_NAME_LENGTH}`;
      save();
    };
    nameMeta.append(playerLabel, nameCount);
    nameField.append(nameMeta, inp);

    // Botón que abre la paleta: se ve el color, no hay que leer un desplegable.
    const btnColor = document.createElement('button');
    btnColor.className = 'color-btn';
    const paintBtn = key => {
      btnColor.textContent = colorNames()[normalizeColor(key)];
      btnColor.style.background = hexOf(key);
      btnColor.style.color = textOn(hexOf(key));
      row.style.setProperty('--player-color', hexOf(key));
    };
    paintBtn(player.color);
    btnColor.onclick = async () => {
      const chosen = await modal(t('select_color'), Object.keys(colorNames()).map(key => ({
        label: colorNames()[key], value: key, bg: hexOf(key)
      })).concat([{ label: t('cancel'), value: undefined, cls: 'btn-soft' }]));
      if (!chosen) return;
      player.color = chosen;
      paintBtn(chosen);
      chip.style.background = hexOf(chosen);
      save();
    };

    row.append(chip, nameField, btnColor);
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
    renderPlayerRows(true);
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
    if (fromRemoved || !currentPlayer()) {
      recomputeDead();
      const next = state.players.find(p => !dead.has(p.id) && !isFull(p.id))
        || state.players.find(p => !dead.has(p.id))
        || state.players[0];
      state.turnId = next.id;
      return;
    }
    // Saltea a los eliminados y a los que ya completaron su planilla.
    let idx = state.players.findIndex(p => p.id === state.turnId);
    for (let i = 1; i <= state.players.length; i++) {
      const next = state.players[(idx + i) % state.players.length];
      if (!dead.has(next.id) && !isFull(next.id)) { state.turnId = next.id; return; }
    }
    const fallback = state.players.find(p => !dead.has(p.id) && !isFull(p.id))
      || state.players.find(p => !dead.has(p.id))
      || state.players[(idx + 1) % state.players.length];
    state.turnId = fallback.id;
  }

  /* ---------- Tablero ---------- */
  function renderScoreBoard() {
    const grid = qs('#scoreGrid');
    recomputeDead();
    const turn = currentPlayer();
    if (!gameOver() && turn && (dead.has(turn.id) || isFull(turn.id))) {
      advanceTurn();
      save();
    }
    grid.innerHTML = '';
    if (stackedScoreboard()) {
      grid.classList.add('mobile-score-board');
      grid.style.gridTemplateColumns = 'minmax(0, 1fr)';
      renderMobileScoreBoard(grid);
      renderTurnLabel();
      return;
    }
    grid.classList.remove('mobile-score-board');
    grid.style.gridTemplateColumns = `minmax(84px, 1.2fr) repeat(${state.players.length}, minmax(88px, 1fr))`;

    grid.appendChild(headerCell(t('category_header'), 'corner'));
    const best = Math.max(0, ...alive().map(p => totalOf(p.id)));
    state.players.forEach((p, i) => {
      const cell = headerCell(playerName(p, i), 'player-head');
      cell.title = playerName(p, i);
      paint(cell, p);
      if (p.id === state.turnId) cell.classList.add('is-turn');
      if (dead.has(p.id)) {
        cell.classList.add('is-dead');
        cell.title = gameOver() ? playerName(p, i) : t('eliminated');
        if (!gameOver()) appendEliminationBadge(cell);
      } else if (best > 0 && totalOf(p.id) === best) {
        const crown = document.createElement('span');
        crown.className = 'leader-crown';
        crown.textContent = '👑';
        cell.appendChild(crown);
      }
      grid.appendChild(cell);
    });

    boardCategories().forEach((cat, ridx) => {
      const label = headerCell(cat, 'cat-head');
      label.classList.add(ridx % 2 === 0 ? 'row-even' : 'row-odd');
      grid.appendChild(label);
      state.players.forEach(p => grid.appendChild(scoreCell(p, ridx)));
    });

    grid.appendChild(headerCell(t('total'), 'cat-head total-head'));
    state.players.forEach(p => {
      const cell = document.createElement('div');
      cell.className = 'cell total-cell';
      cell.textContent = totalOf(p.id);
      paint(cell, p);
      if (dead.has(p.id)) cell.classList.add('is-dead');
      grid.appendChild(cell);
    });

    renderTurnLabel();
  }

  function renderMobileScoreBoard(grid) {
    const best = Math.max(0, ...alive().map(p => totalOf(p.id)));
    state.players.forEach((player, index) => {
      const card = document.createElement('section');
      card.className = 'mobile-player-card';
      card.style.setProperty('--player-color', hexOf(player.color));
      if (dead.has(player.id)) card.classList.add('is-eliminated');

      const heading = headerCell(playerName(player, index), 'mobile-player-title');
      heading.title = playerName(player, index);
      paint(heading, player);
      if (player.id === state.turnId) heading.classList.add('is-turn');
      if (dead.has(player.id)) {
        heading.classList.add('is-dead');
        heading.title = gameOver() ? playerName(player, index) : t('eliminated');
        if (!gameOver()) appendEliminationBadge(heading);
      } else if (best > 0 && totalOf(player.id) === best) {
        const crown = document.createElement('span');
        crown.className = 'leader-crown';
        crown.textContent = '👑';
        heading.appendChild(crown);
      }
      card.appendChild(heading);

      const rows = document.createElement('div');
      rows.className = 'mobile-score-list';
      boardCategories().forEach((category, categoryIndex) => {
        const row = document.createElement('div');
        row.className = 'mobile-score-row ' + (categoryIndex % 2 === 0 ? 'row-even' : 'row-odd');
        const label = document.createElement('span');
        label.className = 'mobile-category-label';
        label.textContent = category;
        row.append(label, scoreCell(player, categoryIndex));
        rows.appendChild(row);
      });

      const totalRow = document.createElement('div');
      totalRow.className = 'mobile-score-row mobile-total-row';
      const totalLabel = document.createElement('span');
      totalLabel.className = 'mobile-category-label';
      totalLabel.textContent = t('total');
      const total = document.createElement('div');
      total.className = 'mobile-total-cell';
      total.textContent = totalOf(player.id);
      paint(total, player);
      if (dead.has(player.id)) total.classList.add('is-dead');
      totalRow.append(totalLabel, total);
      rows.appendChild(totalRow);
      card.appendChild(rows);
      grid.appendChild(card);
    });
  }

  function paint(el, player) {
    const hex = hexOf(player.color);
    el.style.background = hex;
    el.style.color = textOn(hex);
  }

  function headerCell(text, cls) {
    const div = document.createElement('div');
    div.className = 'cell head ' + (cls || '');
    div.textContent = text;
    return div;
  }

  function appendEliminationBadge(container) {
    const badge = document.createElement('span');
    badge.className = 'elimination-badge';
    badge.textContent = t('eliminated_badge');
    badge.setAttribute('aria-hidden', 'true');
    container.setAttribute('aria-label', `${container.textContent} — ${t('eliminated_badge')}`);
    container.appendChild(badge);
  }

  function scoreCell(player, catIdx) {
    const value = scoreOf(player.id, catIdx);
    const btn = document.createElement('button');
    btn.className = 'cell score-btn';
    paint(btn, player);
    if (value === undefined) {
      btn.textContent = '·';
      btn.classList.add('is-empty');
    } else if (value === 'X') {
      btn.textContent = '✕';
      btn.classList.add('is-scratched');
    } else {
      btn.textContent = value;
    }
    if (dead.has(player.id)) btn.classList.add('is-dead');
    btn.setAttribute('aria-label', `${playerName(player)} — ${categories()[catIdx]}`);
    btn.onclick = () => onScoreClick(player, catIdx);
    return btn;
  }

  const gameOver = () => state.started && state.players.length >= MIN_PLAYERS &&
    (isComplete() || alive().length === 1);

  function winners() {
    const pool = alive().length ? alive() : state.players;
    const best = Math.max(...pool.map(p => totalOf(p.id)));
    return { list: pool.filter(p => totalOf(p.id) === best), score: best };
  }

  function renderTurnLabel() {
    const label = qs('#turnLabel');
    const banner = qs('#winnerBanner');

    if (gameOver()) {
      const { list, score } = winners();
      banner.textContent = list.length === 1
        ? t('winner_msg', { name: playerName(list[0]), score })
        : t('tie_msg', { names: list.map(p => playerName(p)).join(', '), score });
      banner.hidden = false;
      label.textContent = t('end_game');
    } else {
      banner.hidden = true;
      const p = currentPlayer();
      label.textContent = `${t('turn_of')} ${p ? playerName(p) : ''}`.trim();
    }
  }

  /* ---------- Sonido y música alternada ---------- */
  const MUSIC_TRACKS = [
    encodeURI('MUSICA GENERALA.mp3'),
    encodeURI('MUSICA GENERALA 2.mp3')
  ];
  const NORMAL_MUSIC_VOL = 0.35;
  const DUCKED_MUSIC_VOL = 0.08;

  let audioCtx = null;
  let bgMusic = null;
  let trackIdx = 0;
  let duckTimer = null;

  function audio() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    } catch (e) { return null; }
  }

  function ensureMusic() {
    if (bgMusic) return bgMusic;
    bgMusic = new Audio(MUSIC_TRACKS[trackIdx]);
    bgMusic.preload = 'auto';
    bgMusic.volume = NORMAL_MUSIC_VOL;
    bgMusic.addEventListener('ended', () => {
      trackIdx = (trackIdx + 1) % MUSIC_TRACKS.length;
      bgMusic.src = MUSIC_TRACKS[trackIdx];
      if (!state.muted) bgMusic.play().catch(() => {});
    });
    return bgMusic;
  }

  function startMusicOnGesture() {
    if (state.muted) return;
    const m = ensureMusic();
    if (m.paused) m.play().catch(() => {});
  }

  // Baja el volumen de fondo mientras suena el festejo sin cortarlo ni reiniciar la pista.
  function duckMusicForCelebration(durationMs = 1300) {
    if (!bgMusic || state.muted) return;
    clearTimeout(duckTimer);
    bgMusic.volume = DUCKED_MUSIC_VOL;
    duckTimer = setTimeout(() => {
      if (bgMusic && !state.muted) bgMusic.volume = NORMAL_MUSIC_VOL;
    }, durationMs);
  }

  function updateMuteButtons() {
    const text = state.muted ? '🔇' : '🔊';
    qsa('.btn-mute').forEach(btn => {
      btn.textContent = text;
      btn.setAttribute('aria-pressed', String(state.muted));
      btn.title = state.muted ? 'Activar sonido' : 'Silenciar sonido';
    });
  }

  function toggleMute() {
    state.muted = !state.muted;
    save();
    updateMuteButtons();
    if (state.muted) {
      clearTimeout(duckTimer);
      if (bgMusic) bgMusic.pause();
    } else {
      const m = ensureMusic();
      m.volume = NORMAL_MUSIC_VOL;
      m.play().catch(() => {});
    }
  }

  function beep({ from, to, dur, type = 'sine', vol = 0.35, at = 0 }) {
    const ctx = audio();
    if (!ctx || state.muted) return;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    const t0 = ctx.currentTime + at;
    osc.frequency.setValueAtTime(from, t0);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  const playClick = () => beep({ from: 800, to: 150, dur: 0.15 });
  const playVictorySound = () => {
    duckMusicForCelebration(1400);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      beep({ from: f, to: f, dur: 0.45, type: 'triangle', vol: 0.25, at: i * 0.15 }));
  };

  // Arranca la música en el primer gesto y reproduce el click en botones.
  document.addEventListener('pointerdown', startMusicOnGesture, { passive: true });
  document.addEventListener('click', e => {
    startMusicOnGesture();
    if (e.target.closest('button')) playClick();
  }, true);

  /* ---------- Festejo ---------- */
  function createConfetti(container) {
    const colors = ['#FFD700', '#FF6347', '#32CD32', '#1E90FF', '#BA55D3', '#FF4500', '#9370DB', '#20B2AA'];
    const count = window.innerWidth < 480 ? 50 : 100;
    for (let i = 0; i < count; i++) {
      const c = document.createElement('div');
      const size = Math.random() * 10 + 5;
      c.className = 'confetti';
      c.style.background = colors[Math.floor(Math.random() * colors.length)];
      c.style.left = Math.random() * 100 + '%';
      c.style.width = c.style.height = size + 'px';
      c.style.opacity = Math.random() * 0.8 + 0.2;
      c.style.animation = `confettiFall ${Math.random() * 3 + 2}s ${Math.random() * 2}s linear forwards`;
      container.appendChild(c);
    }
    setTimeout(() => qsa('.confetti', container).forEach(c => c.remove()), 7000);
  }

  function showWinnerAnimation() {
    const { list, score } = winners();
    const isTie = list.length > 1;

    const overlay = document.createElement('div');
    overlay.id = 'winnerOverlay';

    const title = document.createElement('h1');
    title.className = 'winner-title';
    title.textContent = isTie
      ? t('tie_msg', { names: list.map(p => playerName(p)).join(', '), score })
      : t('winner_msg', { name: playerName(list[0]), score });

    const msg = document.createElement('div');
    msg.className = 'winner-message';
    msg.textContent = isTie ? t('congrats_tie') : t('congrats');

    const summary = document.createElement('div');
    summary.className = 'winner-summary';
    const heading = document.createElement('h3');
    heading.textContent = t('end_game');
    summary.appendChild(heading);

    const table = document.createElement('div');
    table.className = 'summary-grid';
    table.style.gridTemplateColumns = `1.2fr repeat(${state.players.length}, 1fr)`;
    const push = (text, cls, player, isWinner) => {
      const cell = document.createElement('div');
      cell.className = 'summary-cell ' + (cls || '');
      cell.textContent = text;
      if (player) paint(cell, player);
      if (isWinner) cell.classList.add('is-winner');
      table.appendChild(cell);
    };

    push(t('category_header'), 'summary-header');
    state.players.forEach((p, i) => push(playerName(p, i), 'summary-header', p, list.includes(p)));
    categories().forEach((cat, ridx) => {
      push(cat, 'summary-header');
      state.players.forEach(p => {
        const v = scoreOf(p.id, ridx);
        push(v === undefined ? '·' : (v === 'X' ? '✕' : v), '', p, list.includes(p));
      });
    });
    push(t('total'), 'summary-header');
    state.players.forEach(p => push(totalOf(p.id), 'summary-total', p, list.includes(p)));
    summary.appendChild(table);

    const close = document.createElement('button');
    close.className = 'btn-dark';
    close.textContent = t('close');
    close.onclick = () => {
      clearTimeout(duckTimer);
      if (bgMusic && !state.muted) bgMusic.volume = NORMAL_MUSIC_VOL;
      overlay.remove();
    };

    overlay.append(title, msg, summary, close);
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('is-visible'));
    createConfetti(overlay);
    playVictorySound();
  }

  function maybeCelebrate() {
    if (!gameOver() || state.winnerShown) return;
    state.winnerShown = true;
    save();
    showWinnerAnimation();
  }

  /* ---------- Anotar ---------- */
  async function onScoreClick(player, catIdx) {
    const current = currentPlayer();
    const isEliminated = dead.has(player.id);
    if (isEliminated) {
      const ok = await confirmBox(t('confirm_eliminated_score', { name: playerName(player) }));
      if (!ok) return;
    } else if (current && player.id !== current.id) {
      const ok = await confirmBox(t('confirm_turn', {
        target: playerName(player), current: playerName(current)
      }));
      if (!ok) return;
    }

    const valid = validScores(catIdx);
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
    const eliminatedBefore = new Set(dead);
    setScore(player.id, catIdx, chosen === '__clear__' ? undefined : chosen);
    state.started = true;
    const shouldAdvanceTurn = wasEmpty && chosen !== '__clear__' && current && player.id === current.id;
    recomputeDead();
    const newlyEliminated = state.players.filter(p => dead.has(p.id) && !eliminatedBefore.has(p.id));
    if (shouldAdvanceTurn || (current && (dead.has(current.id) || isFull(current.id)))) advanceTurn();
    save();
    renderScoreBoard();
    if (newlyEliminated.length && !gameOver()) {
      await notify(newlyEliminated.map(p => t('elimination_notice', { name: playerName(p) })).join(' '));
    }
    maybeCelebrate();
  }

  /* ---------- Idioma ---------- */
  function applyLanguage() {
    document.documentElement.lang = state.lang;
    qs('#welcomeLabel').textContent = t('home_welcome');
    qs('#btnStart').textContent = t('home_title');
    qs('#btnLang').textContent = t('home_lang');
    qs('#langTitle').textContent = t('choose_language');
    qs('#menuTitle').textContent = t('welcome');
    qs('#btnRules').textContent = t('rules_button');
    qs('#rulesTitle').textContent = t('rules_title');
    qs('#rulesLead').textContent = t('rules_lead');
    qs('#rulesTurnTitle').textContent = t('rules_turn_title');
    qs('#rulesTurnText').textContent = t('rules_turn_text');
    qs('#rulesCategoriesTitle').textContent = t('rules_categories_title');
    qs('#rulesNumbers').textContent = t('rules_numbers');
    qs('#rulesFigures').textContent = t('rules_figures');
    qs('#rulesGenerala').textContent = t('rules_generala');
    qs('#rulesMarkTitle').textContent = t('rules_mark_title');
    qs('#rulesMarkText').textContent = t('rules_mark_text');
    qs('#rulesEndTitle').textContent = t('rules_end_title');
    qs('#rulesEndText').textContent = t('rules_end_text');
    qs('#rulesDiceNote').textContent = t('rules_dice_note');
    qs('#btnNew').textContent = t('new_game');
    qs('#btnLoad').textContent = t('load_game');
    qsa('#btnLangBack, #btnRulesBack, #btnMenuBack, #btnScoreBack').forEach(b => b.textContent = t('back_to_menu'));
    updateMuteButtons();
  }

  const langGrid = qs('#langGrid');
  Object.keys(TRANSLATIONS).forEach(code => {
    const btn = document.createElement('button');
    btn.className = 'btn-dark';
    btn.textContent = code.toUpperCase();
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
  qs('#btnRules').onclick = () => goto('rules');
  qs('#btnLangBack').onclick = () => goto('home');
  qs('#btnRulesBack').onclick = () => goto('home');
  qs('#btnAdd').onclick = addPlayer;
  qs('#btnRemove').onclick = removePlayer;
  qs('#btnMenuBack').onclick = () => goto('home');
  qs('#btnScoreBack').onclick = () => goto('menu');
  qs('#btnMuteHome').onclick = toggleMute;
  qs('#btnMuteScore').onclick = toggleMute;

  qs('#btnNew').onclick = async () => {
    if (state.started && !await confirmBox(t('confirm_new_game'))) return;
    state.scores = {};
    state.started = false;
    state.winnerShown = false;
    state.turnId = state.players[0] ? state.players[0].id : null;
    save();
    goto('score');
  };

  qs('#btnLoad').onclick = () => {
    if (!state.started) return notify(t('no_saved_game'));
    goto('score');
  };

  /* ---------- Arranque ---------- */
  window.matchMedia('(max-width: 900px)').addEventListener('change', () => {
    if (qs('#score').classList.contains('active')) renderScoreBoard();
  });

  state.players.forEach(p => { p.color = normalizeColor(p.color); });
  if (!currentPlayer() && state.players.length) state.turnId = state.players[0].id;
  applyLanguage();
  goto('home');
  save();
})();
