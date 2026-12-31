/* ============================================================
   Tipsy Land — Game Engine, Sound Synthesizer & UI Controller
   ============================================================ */

(() => {
  'use strict';

  const STORAGE_KEY = 'tipsyland_save_v1';
  const { TOKENS, SPACE_TYPES, CLASSIC_BOARD, EXPRESS_BOARD, DECKS, WILD_SUGGESTIONS, MINIGAMES } = TIPSY_DATA;

  const DEFAULT_NAMES = ['Alex', 'Jamie', 'Sam', 'Taylor', 'Jordan', 'Riley', 'Morgan', 'Casey'];
  const DEFAULT_COUPLE_NAMES = ['Team Fizz', 'Team Shots', 'Team Neon', 'Team Chaos'];

  // ---------------- Web Audio Synthesizer ----------------
  let audioCtx = null;
  function getAudio() {
    if (!state.settings.soundOn) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration = 0.12, type = 'sine', volume = 0.08, delay = 0) {
    const ctx = getAudio();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const sfx = {
    rollTick() {
      playTone(220 + Math.random() * 240, 0.045, 'triangle', 0.06);
    },
    hop(stepIndex) {
      playTone(300 + stepIndex * 38, 0.09, 'sine', 0.08);
    },
    landGood() {
      playTone(523.25, 0.12, 'triangle', 0.08, 0);
      playTone(659.25, 0.14, 'triangle', 0.08, 0.08);
      playTone(783.99, 0.22, 'triangle', 0.08, 0.16);
    },
    landSpicy() {
      playTone(440, 0.12, 'sawtooth', 0.05, 0);
      playTone(554.37, 0.18, 'triangle', 0.07, 0.09);
    },
    clink() {
      playTone(1320, 0.18, 'sine', 0.06, 0);
      playTone(1760, 0.24, 'sine', 0.05, 0.03);
    },
    buzz() {
      playTone(165, 0.22, 'sawtooth', 0.07, 0);
      playTone(130, 0.28, 'sawtooth', 0.06, 0.12);
    },
    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      notes.forEach((n, i) => playTone(n, i === notes.length - 1 ? 0.5 : 0.14, 'triangle', 0.09, i * 0.11));
    }
  };

  // ---------------- Modern Top-Layer Exit Animation Fallback ----------------
  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay();
  }

  async function closeDialogAnimated(dialog) {
    if (!dialog || !dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute('data-closing', '');
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 400))
        ]);
      }
      if (!dialog.hasAttribute('data-closing')) return;
      dialog.removeAttribute('data-closing');
    }
    dialog.close();
  }

  // Fallback light-dismiss for closedby="any" (Safari)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, dialog)) closeDialogAnimated(dialog);
      });
    }
  }

  // ---------------- Application State ----------------
  const state = {
    screen: 'setup', // 'setup' | 'game'
    settings: {
      gameMode: 'classic', // 'classic' | 'speedrun' | 'couples'
      drinkMode: 'party', // 'party' | 'mocktail'
      spicyLevel: 'classic', // 'chill' | 'classic' | 'wild'
      noRepeatUpgrade: true,
      truthEscalation: true,
      exactFinish: false,
      soundOn: true
    },
    setupPlayers: [
      { name: 'Alex', tokenId: 'martini' },
      { name: 'Jamie', tokenId: 'beer' },
      { name: 'Sam', tokenId: 'shot' },
      { name: 'Taylor', tokenId: 'disco' }
    ],
    board: CLASSIC_BOARD,
    players: [],
    currentIndex: 0,
    round: 1,
    phase: 'ready', // 'ready' | 'rolling' | 'moving' | 'event' | 'finished'
    lastRoll: 1,
    seenPrompts: {}, // key -> count
    houseRules: [],
    logs: [],
    winnerId: null
  };

  let speedTimerInterval = null;
  let speedTimeLeft = 5.0;
  let quickdrawTimeout = null;
  let categoryInterval = null;
  let confettiRAF = null;

  // ---------------- DOM References ----------------
  const els = {
    live: document.getElementById('live-announcer'),
    confetti: document.getElementById('confetti-canvas'),
    headerModeTag: document.getElementById('header-mode-tag'),
    btnAddRule: document.getElementById('btn-add-rule'),
    btnOpenLog: document.getElementById('btn-open-log'),
    btnSoundToggle: document.getElementById('btn-sound-toggle'),
    soundIcon: document.getElementById('sound-icon'),
    soundLabel: document.getElementById('sound-label'),
    btnOpenRules: document.getElementById('btn-open-rules'),
    btnReturnSetup: document.getElementById('btn-return-setup'),

    setupView: document.getElementById('setup-view'),
    setupForm: document.getElementById('setup-form'),
    playersSectionTitle: document.getElementById('players-section-title'),
    playersHint: document.getElementById('players-hint'),
    playerCountBadge: document.getElementById('player-count-badge'),
    playersList: document.getElementById('players-list'),
    btnAddPlayer: document.getElementById('btn-add-player'),
    btnRandomizeOrder: document.getElementById('btn-randomize-order'),
    btnResumeGame: document.getElementById('btn-resume-game'),

    gameView: document.getElementById('game-view'),
    houseRulesBar: document.getElementById('house-rules-bar'),
    houseRulesChips: document.getElementById('house-rules-chips'),
    boardGrid: document.getElementById('board-grid'),
    boardPathSvg: document.getElementById('board-path-svg'),
    tokensLayer: document.getElementById('tokens-layer'),

    roundLabel: document.getElementById('round-label'),
    modeChip: document.getElementById('mode-chip'),
    activeTokenPreview: document.getElementById('active-token-preview'),
    activePlayerName: document.getElementById('active-player-name'),
    activePlayerPos: document.getElementById('active-player-pos'),
    speedTimerWrap: document.getElementById('speed-timer-wrap'),
    speedTimerSec: document.getElementById('speed-timer-sec'),
    speedTimerFill: document.getElementById('speed-timer-fill'),
    btnRollDice: document.getElementById('btn-roll-dice'),
    dieVisual: document.getElementById('die-visual'),
    rollStatusTitle: document.getElementById('roll-status-title'),
    rollStatusSub: document.getElementById('roll-status-sub'),
    btnRollCta: document.getElementById('btn-roll-cta'),
    sipUnitLabel: document.getElementById('sip-unit-label'),
    standingsList: document.getElementById('standings-list'),

    eventDialog: document.getElementById('event-dialog'),
    eventBand: document.getElementById('event-band'),
    eventIcon: document.getElementById('event-icon'),
    eventTypeLabel: document.getElementById('event-type-label'),
    eventOwnerPill: document.getElementById('event-owner-pill'),
    eventUpgradeBanner: document.getElementById('event-upgrade-banner'),
    eventTitle: document.getElementById('event-title'),
    eventText: document.getElementById('event-text'),
    eventInteractive: document.getElementById('event-interactive'),
    eventActions: document.getElementById('event-actions'),

    wildDialog: document.getElementById('wild-dialog'),
    wildRuleInput: document.getElementById('wild-rule-input'),
    wildQuickChips: document.getElementById('wild-quick-chips'),
    btnSaveWildRule: document.getElementById('btn-save-wild-rule'),

    logDialog: document.getElementById('log-dialog'),
    thSips: document.getElementById('th-sips'),
    thShots: document.getElementById('th-shots'),
    statsTableBody: document.getElementById('stats-table-body'),
    eventLogList: document.getElementById('event-log-list'),

    rulesDialog: document.getElementById('rules-dialog'),

    winnerDialog: document.getElementById('winner-dialog'),
    winnerTitle: document.getElementById('winner-title'),
    winnerSubtitle: document.getElementById('winner-subtitle'),
    winnerAwards: document.getElementById('winner-awards'),
    btnWinnerSetup: document.getElementById('btn-winner-setup'),
    btnPlayAgain: document.getElementById('btn-play-again')
  };

  // ---------------- Utility Helpers ----------------
  function announce(msg) {
    if (!els.live) return;
    els.live.textContent = '';
    setTimeout(() => {
      els.live.textContent = msg;
    }, 30);
  }

  function getTokenById(id) {
    return TOKENS.find((t) => t.id === id) || TOKENS[0];
  }

  function getDrinkWords() {
    if (state.settings.drinkMode === 'mocktail') {
      return {
        sip: 'sip',
        sips: 'sips',
        Sip: 'Sip',
        Sips: 'Sips',
        shot: 'big gulp',
        shots: 'big gulps',
        Shot: 'Gulp',
        Shots: 'Gulps',
        drink: 'hydrate',
        bar: 'snack bar'
      };
    }
    return {
      sip: 'sip',
      sips: 'sips',
      Sip: 'Sip',
      Sips: 'Sips',
      shot: 'shot',
      shots: 'shots',
      Shot: 'Shot',
      Shots: 'Shots',
      drink: 'drink',
      bar: 'bar'
    };
  }

  function adaptText(str) {
    if (state.settings.drinkMode !== 'mocktail') return str;
    return str
      .replace(/\bpenalty shot\b/gi, 'big gulp')
      .replace(/\bshot\b/gi, 'gulp')
      .replace(/\bdrunk\b/gi, 'hyped')
      .replace(/\bnightclub or bar\b/gi, 'party venue')
      .replace(/\bbar or club\b/gi, 'party venue')
      .replace(/\bat the bar\b/gi, 'by the snack table');
  }

  function sipLabel(n) {
    const w = getDrinkWords();
    return `${n} ${n === 1 ? w.sip : w.sips}`;
  }

  function addLog(text) {
    state.logs.unshift({
      round: state.round,
      text
    });
    if (state.logs.length > 40) state.logs.pop();
  }

  function saveState() {
    try {
      const payload = {
        settings: state.settings,
        setupPlayers: state.setupPlayers,
        boardType: state.board === EXPRESS_BOARD ? 'express' : 'classic',
        players: state.players,
        currentIndex: state.currentIndex,
        round: state.round,
        lastRoll: state.lastRoll,
        seenPrompts: state.seenPrompts,
        houseRules: state.houseRules,
        logs: state.logs,
        winnerId: state.winnerId,
        activeGame: state.screen === 'game' && state.phase !== 'finished'
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // Filter deck by spicy level & support No Repeat Upgrade
  function drawPrompt(category) {
    const all = DECKS[category] || [];
    const allowedLevels =
      state.settings.spicyLevel === 'chill'
        ? ['chill']
        : state.settings.spicyLevel === 'classic'
          ? ['chill', 'classic']
          : ['chill', 'classic', 'wild'];

    let pool = all.filter((item) => allowedLevels.includes(item.level));
    if (pool.length === 0) pool = all;

    // Prefer unseen prompts, but still allow repeats ~18% of the time if No Repeat rule is on & >= 4 seen
    const unseen = pool.filter((item) => !state.seenPrompts[`${category}:${item.text}`]);
    let chosen;
    if (unseen.length === 0) {
      chosen = pool[Math.floor(Math.random() * pool.length)];
    } else if (
      state.settings.noRepeatUpgrade &&
      pool.length - unseen.length >= 4 &&
      Math.random() < 0.18
    ) {
      const seenPool = pool.filter((item) => state.seenPrompts[`${category}:${item.text}`]);
      chosen = seenPool[Math.floor(Math.random() * seenPool.length)];
    } else {
      chosen = unseen[Math.floor(Math.random() * unseen.length)];
    }

    const key = `${category}:${chosen.text}`;
    const prevCount = state.seenPrompts[key] || 0;
    state.seenPrompts[key] = prevCount + 1;

    return {
      text: adaptText(chosen.text),
      isRepeat: prevCount >= 1 && state.settings.noRepeatUpgrade,
      penaltyMultiplier: prevCount >= 1 && state.settings.noRepeatUpgrade ? 2 : 1
    };
  }

  // ---------------- Setup Screen Logic ----------------
  function getSetupBounds() {
    const mode = document.querySelector('input[name="gameMode"]:checked')?.value || 'classic';
    return mode === 'couples' ? { min: 2, max: 4, isCouples: true } : { min: 2, max: 8, isCouples: false };
  }

  function renderSetupPlayers() {
    const { min, max, isCouples } = getSetupBounds();
    els.playersSectionTitle.textContent = isCouples ? '2. Pair Up Your Teams' : '2. Assemble Your Squad';
    els.playersHint.textContent = isCouples
      ? 'Each couple shares one token and takes every sip together! Tap any icon to swap.'
      : 'Pick a unique name and token for each player. Tap any token icon to swap it!';

    if (state.setupPlayers.length > max) {
      state.setupPlayers = state.setupPlayers.slice(0, max);
    }

    els.playerCountBadge.textContent = `${state.setupPlayers.length} / ${max}`;
    els.btnAddPlayer.disabled = state.setupPlayers.length >= max;
    els.btnAddPlayer.innerHTML = `<span aria-hidden="true">＋</span> Add ${isCouples ? 'Couple' : 'Player'}`;

    els.playersList.innerHTML = '';
    state.setupPlayers.forEach((p, idx) => {
      const tok = getTokenById(p.tokenId);
      const row = document.createElement('div');
      row.className = 'player-row';

      const tokBtn = document.createElement('button');
      tokBtn.type = 'button';
      tokBtn.className = 'token-picker-btn';
      tokBtn.style.background = tok.bg;
      tokBtn.style.boxShadow = `0 0 10px ${tok.color}55`;
      tokBtn.setAttribute('aria-label', `Change token for player ${idx + 1}, currently ${tok.name}`);
      tokBtn.innerHTML = tok.svg;
      tokBtn.addEventListener('click', () => cyclePlayerToken(idx));

      const wrap = document.createElement('div');
      wrap.className = 'player-input-wrap';
      const label = document.createElement('label');
      label.className = 'visually-hidden';
      label.setAttribute('for', `setup-player-${idx}`);
      label.textContent = `${isCouples ? 'Couple' : 'Player'} ${idx + 1} name`;

      const input = document.createElement('input');
      input.id = `setup-player-${idx}`;
      input.className = 'player-name-input';
      input.type = 'text';
      input.maxLength = 20;
      input.value = p.name;
      input.placeholder = isCouples ? DEFAULT_COUPLE_NAMES[idx] || `Team ${idx + 1}` : `Player ${idx + 1}`;
      input.addEventListener('input', (e) => {
        state.setupPlayers[idx].name = e.target.value;
      });
      wrap.append(label, input);

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'remove-player-btn';
      removeBtn.setAttribute('aria-label', `Remove ${p.name || 'player ' + (idx + 1)}`);
      removeBtn.disabled = state.setupPlayers.length <= min;
      removeBtn.textContent = '✕';
      removeBtn.addEventListener('click', () => {
        state.setupPlayers.splice(idx, 1);
        renderSetupPlayers();
      });

      row.append(tokBtn, wrap, removeBtn);
      els.playersList.appendChild(row);
    });
  }

  function cyclePlayerToken(playerIdx) {
    const currentId = state.setupPlayers[playerIdx].tokenId;
    const currentPos = TOKENS.findIndex((t) => t.id === currentId);
    const usedByOthers = new Set(
      state.setupPlayers.filter((_, i) => i !== playerIdx).map((p) => p.tokenId)
    );
    for (let step = 1; step <= TOKENS.length; step++) {
      const candidate = TOKENS[(currentPos + step) % TOKENS.length];
      if (!usedByOthers.has(candidate.id)) {
        state.setupPlayers[playerIdx].tokenId = candidate.id;
        renderSetupPlayers();
        playTone(460, 0.06, 'sine', 0.05);
        return;
      }
    }
  }

  function addSetupPlayer() {
    const { max, isCouples } = getSetupBounds();
    if (state.setupPlayers.length >= max) return;
    const used = new Set(state.setupPlayers.map((p) => p.tokenId));
    const freeTok = TOKENS.find((t) => !used.has(t.id)) || TOKENS[state.setupPlayers.length % TOKENS.length];
    const pool = isCouples ? DEFAULT_COUPLE_NAMES : DEFAULT_NAMES;
    const fallbackName = pool[state.setupPlayers.length % pool.length];
    state.setupPlayers.push({ name: fallbackName, tokenId: freeTok.id });
    renderSetupPlayers();
    playTone(540, 0.07, 'triangle', 0.06);
  }

  function startNewGameFromSetup(e) {
    if (e) e.preventDefault();
    getAudio();

    const mode = document.querySelector('input[name="gameMode"]:checked')?.value || 'classic';
    const drinkMode = document.querySelector('input[name="drinkMode"]:checked')?.value || 'party';
    const spicyLevel = document.querySelector('input[name="spicyLevel"]:checked')?.value || 'classic';

    state.settings.gameMode = mode;
    state.settings.drinkMode = drinkMode;
    state.settings.spicyLevel = spicyLevel;
    state.settings.noRepeatUpgrade = document.getElementById('rule-no-repeat').checked;
    state.settings.truthEscalation = document.getElementById('rule-truth-esc').checked;
    state.settings.exactFinish = document.getElementById('rule-exact-finish').checked;

    state.board = mode === 'speedrun' ? EXPRESS_BOARD : CLASSIC_BOARD;

    state.players = state.setupPlayers.map((sp, i) => ({
      id: `p-${i}-${Date.now()}`,
      name: (sp.name || '').trim() || (mode === 'couples' ? `Team ${i + 1}` : `Player ${i + 1}`),
      tokenId: sp.tokenId,
      pos: 0,
      sips: 0,
      shots: 0,
      daresDone: 0,
      truthsDone: 0,
      penalties: 0,
      timeouts: 0
    }));

    state.currentIndex = 0;
    state.round = 1;
    state.phase = 'ready';
    state.lastRoll = 1;
    state.seenPrompts = {};
    state.houseRules = [];
    state.logs = [];
    state.winnerId = null;

    addLog(`Game started — ${modeLabel(mode)} (${drinkMode === 'mocktail' ? 'Mocktail' : 'Party'} Edition)!`);
    enterGameView();
    saveState();
  }

  function resumeSavedGame() {
    const saved = loadSavedState();
    if (!saved || !saved.activeGame) return;
    state.settings = { ...state.settings, ...saved.settings };
    state.setupPlayers = saved.setupPlayers || state.setupPlayers;
    state.board = saved.boardType === 'express' ? EXPRESS_BOARD : CLASSIC_BOARD;
    state.players = saved.players || [];
    state.currentIndex = saved.currentIndex || 0;
    state.round = saved.round || 1;
    state.lastRoll = saved.lastRoll || 1;
    state.seenPrompts = saved.seenPrompts || {};
    state.houseRules = saved.houseRules || [];
    state.logs = saved.logs || [];
    state.winnerId = null;
    state.phase = 'ready';
    enterGameView();
  }

  function modeLabel(mode) {
    if (mode === 'speedrun') return 'Speed Run';
    if (mode === 'couples') return 'Couples Showdown';
    return 'Classic Night Out';
  }

  // ---------------- Board Rendering & Serpentine Layout ----------------
  function getGridColumns() {
    if (window.innerWidth <= 640) return 4;
    return state.board === EXPRESS_BOARD ? 7 : 8;
  }

  function buildBoardDOM() {
    const cols = getGridColumns();
    const total = state.board.length;
    const rows = Math.ceil(total / cols);

    els.boardGrid.style.setProperty('--cols', String(cols));
    els.boardGrid.innerHTML = '';

    // Place tiles in serpentine order (row 0 L->R, row 1 R->L, etc.)
    const placed = new Array(rows * cols).fill(null);
    state.board.forEach((tile, index) => {
      const row = Math.floor(index / cols);
      const colInRow = index % cols;
      const col = row % 2 === 0 ? colInRow : cols - 1 - colInRow;
      placed[row * cols + col] = { tile, index };
    });

    const w = getDrinkWords();

    placed.forEach((cell) => {
      if (!cell) {
        const spacer = document.createElement('div');
        spacer.setAttribute('aria-hidden', 'true');
        els.boardGrid.appendChild(spacer);
        return;
      }

      const { tile, index } = cell;
      const meta = SPACE_TYPES[tile.type] || SPACE_TYPES.drink;
      const el = document.createElement('div');
      el.className = `board-tile type-${tile.type}`;
      el.dataset.index = String(index);
      el.setAttribute('role', 'listitem');
      el.setAttribute('aria-label', `Tile ${index + 1}: ${adaptText(tile.title)}`);
      el.style.setProperty('--tile-color', meta.color);
      el.style.setProperty('--tile-accent', meta.accent);

      const badgeText = tile.type === 'drink' && tile.action === 'give' ? 'GIVE' : meta.badge;
      const shortText = tile.type === 'drink' ? adaptText(tile.short).replace('Sip', w.Sip) : adaptText(tile.short);

      el.innerHTML = `
        <div class="tile-top">
          <span class="tile-num">${index + 1}</span>
          <span class="tile-badge">${badgeText}</span>
        </div>
        <div class="tile-icon" aria-hidden="true">${meta.icon}</div>
        <div class="tile-label">${shortText}</div>
      `;

      els.boardGrid.appendChild(el);
    });

    // Draw SVG path connecting tiles in numerical order
    syncBoardGeometry();
  }

  function syncBoardGeometry() {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        drawBoardPath();
        renderTokens();
        highlightActiveTile();
      });
    });
  }

  function getTileCenter(index) {
    const frame = els.boardGrid.parentElement;
    const tileEl = els.boardGrid.querySelector(`[data-index="${index}"]`);
    if (!frame || !tileEl) return { x: 0, y: 0 };
    const fr = frame.getBoundingClientRect();
    const tr = tileEl.getBoundingClientRect();
    return {
      x: tr.left - fr.left - frame.clientLeft + tr.width / 2,
      y: tr.top - fr.top - frame.clientTop + tr.height / 2
    };
  }

  function drawBoardPath() {
    const frame = els.boardGrid.parentElement;
    if (!frame) return;
    const fr = frame.getBoundingClientRect();
    els.boardPathSvg.setAttribute('viewBox', `0 0 ${Math.max(1, fr.width)} ${Math.max(1, fr.height)}`);

    const points = state.board.map((_, i) => getTileCenter(i));
    if (points.length < 2) return;

    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 1; i < points.length; i++) {
      d += ` L ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}`;
    }

    els.boardPathSvg.innerHTML = `
      <path d="${d}" fill="none" stroke="rgba(255,224,102,0.16)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" />
      <path d="${d}" fill="none" stroke="rgba(255,255,255,0.42)" stroke-width="3" stroke-dasharray="6 9" stroke-linecap="round" stroke-linejoin="round" />
    `;
  }

  function ensureTokenElements() {
    const existing = els.tokensLayer.querySelectorAll('.board-token');
    if (existing.length === state.players.length) return;
    els.tokensLayer.innerHTML = '';
    state.players.forEach((p) => {
      const tok = getTokenById(p.tokenId);
      const node = document.createElement('div');
      node.className = 'board-token';
      node.dataset.playerId = p.id;
      node.style.setProperty('--tok-bg', tok.bg);
      node.style.setProperty('--tok-color', tok.color);
      node.innerHTML = `<span class="token-pulse"></span>${tok.svg}`;
      els.tokensLayer.appendChild(node);
    });
  }

  function renderTokens(hoppingPlayerId = null) {
    ensureTokenElements();
    const groups = new Map();
    state.players.forEach((p) => {
      if (!groups.has(p.pos)) groups.set(p.pos, []);
      groups.get(p.pos).push(p);
    });

    const activePlayer = state.players[state.currentIndex];
    const offsetsByCount = {
      1: [[0, 0]],
      2: [[-10, 0], [10, 0]],
      3: [[0, -10], [-11, 8], [11, 8]],
      4: [[-11, -9], [11, -9], [-11, 9], [11, 9]]
    };

    state.players.forEach((p) => {
      const node = els.tokensLayer.querySelector(`[data-player-id="${p.id}"]`);
      if (!node) return;
      const group = groups.get(p.pos) || [p];
      const idxInGroup = group.indexOf(p);
      const center = getTileCenter(p.pos);

      let ox = 0;
      let oy = 0;
      if (group.length <= 4) {
        const pair = offsetsByCount[group.length][idxInGroup] || [0, 0];
        ox = pair[0];
        oy = pair[1];
      } else {
        const angle = (idxInGroup / group.length) * Math.PI * 2;
        const r = 13;
        ox = Math.cos(angle) * r;
        oy = Math.sin(angle) * r;
      }

      const jumpY = hoppingPlayerId === p.id ? -16 : 0;
      node.style.transform = `translate3d(${(center.x + ox).toFixed(1)}px, ${(center.y + oy + jumpY).toFixed(1)}px, 0) translate(-50%, -50%)`;
      node.classList.toggle('is-current-turn', activePlayer && p.id === activePlayer.id);
      node.classList.toggle('is-hopping', hoppingPlayerId === p.id);
    });
  }

  function highlightActiveTile() {
    els.boardGrid.querySelectorAll('.board-tile.is-active-tile').forEach((el) => el.classList.remove('is-active-tile'));
    const active = state.players[state.currentIndex];
    if (!active) return;
    const tileEl = els.boardGrid.querySelector(`[data-index="${active.pos}"]`);
    if (tileEl) tileEl.classList.add('is-active-tile');
  }

  // ---------------- Game HUD Updates ----------------
  function enterGameView() {
    state.screen = 'game';
    els.setupView.hidden = true;
    els.gameView.hidden = false;

    els.btnAddRule.hidden = false;
    els.btnOpenLog.hidden = false;
    els.btnReturnSetup.hidden = false;

    const w = getDrinkWords();
    els.sipUnitLabel.textContent = state.settings.drinkMode === 'mocktail' ? 'Hydration' : w.Sips;
    els.thSips.textContent = w.Sips;
    els.thShots.textContent = w.Shots;
    els.headerModeTag.textContent = `${modeLabel(state.settings.gameMode)} · ${state.settings.drinkMode === 'mocktail' ? 'Zero' : '21+'}`;

    els.modeChip.textContent = modeLabel(state.settings.gameMode);
    els.dieVisual.dataset.face = String(state.lastRoll || 1);

    buildBoardDOM();
    renderHouseRulesBar();
    updateTurnHUD();
    startSpeedTimerIfNeeded();
  }

  function updateTurnHUD() {
    const active = state.players[state.currentIndex];
    if (!active) return;

    const tok = getTokenById(active.tokenId);
    const tile = state.board[active.pos];

    els.roundLabel.textContent = `Round ${state.round}`;
    els.activeTokenPreview.style.background = tok.bg;
    els.activeTokenPreview.style.setProperty('--ring-glow', tok.color);
    els.activeTokenPreview.innerHTML = tok.svg;
    els.activePlayerName.textContent = active.name;
    els.activePlayerPos.textContent = `Tile ${active.pos + 1} / ${state.board.length} · ${adaptText(tile.title)}`;

    const canRoll = state.phase === 'ready';
    els.btnRollDice.disabled = !canRoll;
    els.btnRollCta.disabled = !canRoll;

    if (canRoll) {
      els.rollStatusTitle.textContent = `${active.name}, roll!`;
      els.rollStatusSub.textContent =
        state.settings.gameMode === 'speedrun' ? '5 seconds or skip + penalty!' : 'Tap die or press Space / R';
    } else if (state.phase === 'rolling') {
      els.rollStatusTitle.textContent = 'Rolling...';
      els.rollStatusSub.textContent = 'Fingers crossed!';
    } else if (state.phase === 'moving') {
      els.rollStatusTitle.textContent = `Rolled a ${state.lastRoll}!`;
      els.rollStatusSub.textContent = 'Hopping forward...';
    } else if (state.phase === 'event') {
      els.rollStatusTitle.textContent = 'Card Active';
      els.rollStatusSub.textContent = 'Resolve event to continue';
    }

    renderStandings();
    highlightActiveTile();
  }

  function renderStandings() {
    const w = getDrinkWords();
    const sorted = [...state.players].sort((a, b) => b.pos - a.pos || a.sips - b.sips);
    const active = state.players[state.currentIndex];

    els.standingsList.innerHTML = '';
    sorted.forEach((p, idx) => {
      const tok = getTokenById(p.tokenId);
      const li = document.createElement('li');
      li.className = `standing-row${active && p.id === active.id ? ' is-active' : ''}`;
      li.innerHTML = `
        <div class="standing-tok" style="background:${tok.bg}; box-shadow:0 0 10px ${tok.color}55">${tok.svg}</div>
        <div class="standing-meta">
          <span class="standing-name">${idx === 0 && p.pos > 0 ? '👑 ' : ''}${escapeHtml(p.name)}</span>
          <span class="standing-sub">Tile ${p.pos + 1} / ${state.board.length}</span>
        </div>
        <div class="standing-sips">
          ${p.sips} ${p.sips === 1 ? w.sip : w.sips}
          <small>${p.shots} ${p.shots === 1 ? w.shot : w.shots}</small>
        </div>
      `;
      els.standingsList.appendChild(li);
    });
  }

  function renderHouseRulesBar() {
    if (state.houseRules.length === 0) {
      els.houseRulesBar.hidden = true;
      return;
    }
    els.houseRulesBar.hidden = false;
    els.houseRulesChips.innerHTML = '';
    state.houseRules.forEach((rule, idx) => {
      const chip = document.createElement('span');
      chip.className = 'rule-chip';
      const txt = document.createElement('span');
      txt.textContent = rule;
      const del = document.createElement('button');
      del.type = 'button';
      del.setAttribute('aria-label', `Remove rule: ${rule}`);
      del.textContent = '✕';
      del.addEventListener('click', () => {
        state.houseRules.splice(idx, 1);
        renderHouseRulesBar();
        saveState();
      });
      chip.append(txt, del);
      els.houseRulesChips.appendChild(chip);
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[c]);
  }

  // ---------------- Speed Run Timer ----------------
  function stopSpeedTimer() {
    if (speedTimerInterval) {
      clearInterval(speedTimerInterval);
      speedTimerInterval = null;
    }
    els.speedTimerWrap.hidden = true;
  }

  function startSpeedTimerIfNeeded() {
    stopSpeedTimer();
    if (state.screen !== 'game' || state.settings.gameMode !== 'speedrun' || state.phase !== 'ready') return;
    if (anyDialogOpen()) return;

    speedTimeLeft = 5.0;
    els.speedTimerWrap.hidden = false;
    els.speedTimerSec.textContent = '5.0s';
    els.speedTimerFill.style.transform = 'scaleX(1)';

    speedTimerInterval = setInterval(() => {
      if (state.phase !== 'ready' || anyDialogOpen()) {
        stopSpeedTimer();
        return;
      }
      speedTimeLeft = Math.max(0, speedTimeLeft - 0.1);
      els.speedTimerSec.textContent = `${speedTimeLeft.toFixed(1)}s`;
      els.speedTimerFill.style.transform = `scaleX(${speedTimeLeft / 5.0})`;

      if (speedTimeLeft <= 0) {
        stopSpeedTimer();
        handleSpeedRunTimeout();
      }
    }, 100);
  }

  function handleSpeedRunTimeout() {
    const p = state.players[state.currentIndex];
    const w = getDrinkWords();
    p.shots += 1;
    p.timeouts += 1;
    p.penalties += 1;
    sfx.buzz();
    addLog(`${p.name} ran out of time! Penalty: 1 ${w.shot} & skipped turn.`);
    saveState();

    showSimpleEvent({
      type: 'back',
      badge: 'TIMEOUT',
      owner: p.name,
      title: 'Too Slow! ⏱️',
      text: `${p.name} missed the 5-second Speed Run clock! Take 1 penalty ${w.shot} and lose this turn.`,
      buttonText: 'Next Player →',
      onClose: () => advanceTurn()
    });
  }

  function anyDialogOpen() {
    return (
      els.eventDialog.open ||
      els.wildDialog.open ||
      els.logDialog.open ||
      els.rulesDialog.open ||
      els.winnerDialog.open
    );
  }

  // ---------------- Rolling & Hopping ----------------
  async function rollDice() {
    if (state.screen !== 'game' || state.phase !== 'ready' || anyDialogOpen()) return;
    stopSpeedTimer();
    getAudio();

    state.phase = 'rolling';
    updateTurnHUD();

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReduced) {
      els.dieVisual.classList.remove('is-rolling');
      void els.dieVisual.offsetWidth;
      els.dieVisual.classList.add('is-rolling');

      for (let i = 0; i < 6; i++) {
        els.dieVisual.dataset.face = String(1 + Math.floor(Math.random() * 6));
        sfx.rollTick();
        await wait(80);
      }
    }

    const result = 1 + Math.floor(Math.random() * 6);
    state.lastRoll = result;
    els.dieVisual.dataset.face = String(result);
    els.dieVisual.classList.remove('is-rolling');

    const active = state.players[state.currentIndex];
    announce(`${active.name} rolled a ${result}`);

    await movePlayer(active, result);
  }

  async function movePlayer(player, delta) {
    state.phase = 'moving';
    updateTurnHUD();

    const lastIdx = state.board.length - 1;
    const stepDir = delta >= 0 ? 1 : -1;
    const steps = Math.abs(delta);

    for (let i = 0; i < steps; i++) {
      let nextPos = player.pos + stepDir;

      if (nextPos > lastIdx) {
        if (state.settings.exactFinish) {
          // Bounce back from finish!
          const remaining = steps - i;
          for (let b = 0; b < remaining; b++) {
            player.pos = Math.max(0, player.pos - 1);
            sfx.hop(b);
            renderTokens(player.id);
            await wait(190);
            renderTokens(null);
            await wait(60);
          }
          break;
        } else {
          player.pos = lastIdx;
          sfx.hop(i);
          renderTokens(player.id);
          await wait(190);
          renderTokens(null);
          break;
        }
      } else if (nextPos < 0) {
        player.pos = 0;
        break;
      } else {
        player.pos = nextPos;
      }

      const tileEl = els.boardGrid.querySelector(`[data-index="${player.pos}"]`);
      if (tileEl) {
        tileEl.classList.add('is-trail');
        setTimeout(() => tileEl.classList.remove('is-trail'), 280);
      }

      sfx.hop(i);
      renderTokens(player.id);
      await wait(185);
      renderTokens(null);
      await wait(55);
    }

    updateTurnHUD();
    await wait(140);
    resolveLanding(player);
  }

  function resolveLanding(player) {
    const tile = state.board[player.pos];
    const w = getDrinkWords();

    if (tile.type === 'finish') {
      celebrateWinner(player);
      return;
    }

    state.phase = 'event';
    updateTurnHUD();

    if (tile.type === 'boost' || tile.type === 'back') {
      const isBoost = tile.type === 'boost';
      if (isBoost) sfx.landGood();
      else sfx.buzz();
      addLog(`${player.name} hit "${tile.title}" (${tile.delta > 0 ? '+' : ''}${tile.delta} spaces).`);
      showSimpleEvent({
        type: tile.type,
        owner: player.name,
        title: isBoost ? 'Shortcut Boost! 🚀' : 'Uh Oh, Stumble! ↩️',
        text: adaptText(tile.text),
        buttonText: `Move ${tile.delta > 0 ? '+' : ''}${tile.delta} Spaces →`,
        onClose: () => {
          movePlayer(player, tile.delta);
        }
      });
      return;
    }

    if (tile.type === 'drink') {
      sfx.clink();
      if (tile.action === 'self') {
        player.sips += tile.sips;
        addLog(`${player.name} landed on "${tile.title}" (+${sipLabel(tile.sips)}).`);
        saveState();
        showSimpleEvent({
          type: 'drink',
          owner: player.name,
          title: adaptText(tile.title),
          text: adaptText(tile.text),
          buttonText: `Cheers! (+${sipLabel(tile.sips)})`,
          onClose: () => advanceTurn()
        });
      } else if (tile.action === 'give') {
        showGiveSipsEvent(player, tile.sips, adaptText(tile.text));
      }
      return;
    }

    if (tile.type === 'social') {
      sfx.clink();
      const targets =
        tile.action === 'all'
          ? state.players
          : getNeighborPlayers(state.currentIndex);

      targets.forEach((t) => {
        t.sips += tile.sips;
      });
      addLog(`Social! ${tile.action === 'all' ? 'Everyone' : targets.map((t) => t.name).join(' & ')} took ${sipLabel(tile.sips)}.`);
      saveState();

      showSimpleEvent({
        type: 'social',
        owner: tile.action === 'all' ? 'EVERYONE' : targets.map((t) => t.name).join(' & '),
        title: adaptText(tile.title),
        text: adaptText(tile.text),
        buttonText: 'Clink & Continue! 🥂',
        onClose: () => advanceTurn()
      });
      return;
    }

    if (tile.type === 'truth') {
      sfx.landSpicy();
      const card = drawPrompt('truth');
      showTruthOrDareEvent(player, 'truth', card);
      return;
    }

    if (tile.type === 'dare') {
      sfx.landSpicy();
      const card = drawPrompt('dare');
      showTruthOrDareEvent(player, 'dare', card);
      return;
    }

    if (tile.type === 'never') {
      sfx.landSpicy();
      const card = drawPrompt('never');
      showNeverHaveIEverEvent(player, card);
      return;
    }

    if (tile.type === 'spotlight') {
      sfx.landSpicy();
      const card = drawPrompt('spotlight');
      showSpotlightEvent(player, card);
      return;
    }

    if (tile.type === 'team') {
      sfx.landGood();
      const card = drawPrompt('team');
      showTeamDareEvent(player, card);
      return;
    }

    if (tile.type === 'wild') {
      sfx.landGood();
      showWildCardEvent(player);
      return;
    }

    if (tile.type === 'minigame') {
      sfx.landGood();
      showMiniGameEvent(player);
    }
  }

  function getNeighborPlayers(idx) {
    const n = state.players.length;
    if (n <= 2) return state.players.filter((_, i) => i !== idx);
    const prev = state.players[(idx - 1 + n) % n];
    const next = state.players[(idx + 1) % n];
    return prev.id === next.id ? [prev] : [prev, next];
  }

  // ---------------- Dialog Builders ----------------
  function setupEventChrome({ type, badge, owner, title, text, isRepeat }) {
    const meta = SPACE_TYPES[type] || SPACE_TYPES.drink;
    els.eventBand.style.setProperty('--band-color', meta.color);
    els.eventIcon.textContent = meta.icon;
    els.eventTypeLabel.textContent = badge || meta.label;
    els.eventOwnerPill.textContent = owner;
    els.eventTitle.textContent = title;
    els.eventText.textContent = text;
    els.eventUpgradeBanner.hidden = !isRepeat;
    els.eventInteractive.innerHTML = '';
    els.eventActions.innerHTML = '';
  }

  function openEventDialog() {
    if (!els.eventDialog.open) els.eventDialog.showModal();
  }

  function finishEvent(callback) {
    closeDialogAnimated(els.eventDialog).then(() => {
      stopMiniGameTimers();
      callback();
    });
  }

  function showSimpleEvent({ type, badge, owner, title, text, buttonText, onClose }) {
    setupEventChrome({ type, badge, owner, title, text, isRepeat: false });
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-primary';
    btn.autofocus = true;
    btn.textContent = buttonText;
    btn.addEventListener('click', () => finishEvent(onClose));
    els.eventActions.appendChild(btn);
    openEventDialog();
  }

  function showGiveSipsEvent(player, totalSips, text) {
    const w = getDrinkWords();
    const others = state.players.filter((p) => p.id !== player.id);
    const allocation = {};
    others.forEach((p) => (allocation[p.id] = 0));

    setupEventChrome({
      type: 'drink',
      badge: `GIVE ${totalSips}`,
      owner: player.name,
      title: `Hand Out ${totalSips} ${w.Sips}!`,
      text,
      isRepeat: false
    });

    const label = document.createElement('p');
    label.className = 'picker-label';
    const counterSpan = () => Object.values(allocation).reduce((a, b) => a + b, 0);
    label.textContent = `Assigned: 0 / ${totalSips}`;
    els.eventInteractive.appendChild(label);

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = 'btn btn-primary';
    confirmBtn.disabled = true;
    confirmBtn.textContent = `Confirm ${totalSips} ${w.Sips}`;

    others.forEach((other) => {
      const tok = getTokenById(other.tokenId);
      const row = document.createElement('div');
      row.className = 'sip-counter-row';
      row.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;font-weight:800">
          <span class="pick-mini-tok" style="background:${tok.bg}">${tok.svg}</span>
          <span>${escapeHtml(other.name)}</span>
        </div>
      `;
      const stepper = document.createElement('div');
      stepper.className = 'sip-stepper';
      const minus = document.createElement('button');
      minus.type = 'button';
      minus.className = 'step-btn';
      minus.setAttribute('aria-label', `Remove sip from ${other.name}`);
      minus.textContent = '−';

      const val = document.createElement('strong');
      val.textContent = '0';

      const plus = document.createElement('button');
      plus.type = 'button';
      plus.className = 'step-btn';
      plus.setAttribute('aria-label', `Give sip to ${other.name}`);
      plus.textContent = '+';

      const sync = () => {
        val.textContent = String(allocation[other.id]);
        const sum = counterSpan();
        label.textContent = `Assigned: ${sum} / ${totalSips}`;
        confirmBtn.disabled = sum !== totalSips;
      };

      minus.addEventListener('click', () => {
        if (allocation[other.id] > 0) {
          allocation[other.id]--;
          sync();
        }
      });
      plus.addEventListener('click', () => {
        if (counterSpan() < totalSips) {
          allocation[other.id]++;
          sync();
        }
      });

      stepper.append(minus, val, plus);
      row.appendChild(stepper);
      els.eventInteractive.appendChild(row);
    });

    confirmBtn.addEventListener('click', () => {
      const parts = [];
      others.forEach((other) => {
        if (allocation[other.id] > 0) {
          other.sips += allocation[other.id];
          parts.push(`${other.name} (+${allocation[other.id]})`);
        }
      });
      addLog(`${player.name} gave ${w.sips} to ${parts.join(', ')}.`);
      sfx.clink();
      saveState();
      finishEvent(() => advanceTurn());
    });

    els.eventActions.appendChild(confirmBtn);
    openEventDialog();
  }

  function showTruthOrDareEvent(player, kind, card) {
    const w = getDrinkWords();
    const isTruth = kind === 'truth';
    const penaltySips = 2 * card.penaltyMultiplier;
    const penaltyShots = card.penaltyMultiplier;

    setupEventChrome({
      type: kind,
      badge: isTruth ? 'TRUTH' : card.isRepeat ? 'DARE ×2' : 'DARE',
      owner: player.name,
      title: isTruth ? 'Truth or Sip!' : card.isRepeat ? 'Upgraded Dare! ×2' : 'Dare Time!',
      text: card.text,
      isRepeat: card.isRepeat
    });

    const refuseBtn = document.createElement('button');
    refuseBtn.type = 'button';
    refuseBtn.className = 'btn btn-danger';
    refuseBtn.textContent = isTruth
      ? `Skip (+${penaltySips} ${w.sips})`
      : `Refuse (+${penaltyShots} ${penaltyShots === 1 ? w.shot : w.shots})`;
    refuseBtn.addEventListener('click', () => {
      if (isTruth) player.sips += penaltySips;
      else player.shots += penaltyShots;
      player.penalties += 1;
      sfx.clink();
      addLog(`${player.name} skipped a ${kind} (penalty taken!).`);
      saveState();
      finishEvent(() => advanceTurn());
    });

    els.eventActions.appendChild(refuseBtn);

    // Truth Escalation house rule for Dares!
    if (!isTruth && state.settings.truthEscalation) {
      const escBtn = document.createElement('button');
      escBtn.type = 'button';
      escBtn.className = 'btn btn-info';
      escBtn.textContent = 'Force Truth! 💬';
      escBtn.addEventListener('click', () => {
        const truthCard = drawPrompt('truth');
        sfx.landSpicy();
        addLog(`Group escalated ${player.name} to a Truth!`);
        showTruthOrDareEvent(player, 'truth', truthCard);
      });
      els.eventActions.appendChild(escBtn);
    }

    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'btn btn-primary';
    doneBtn.autofocus = true;
    doneBtn.textContent = isTruth ? 'Spilled the Tea ✓' : 'Nailed the Dare ✓';
    doneBtn.addEventListener('click', () => {
      if (isTruth) player.truthsDone += 1;
      else player.daresDone += 1;
      sfx.landGood();
      addLog(`${player.name} completed a ${kind}!`);
      saveState();
      finishEvent(() => advanceTurn());
    });
    els.eventActions.appendChild(doneBtn);

    openEventDialog();
  }

  function showNeverHaveIEverEvent(player, card) {
    const w = getDrinkWords();
    const sips = 1 * card.penaltyMultiplier;
    const selected = new Set();

    setupEventChrome({
      type: 'never',
      badge: 'NHIE',
      owner: 'GROUP',
      title: 'Never Have I Ever...',
      text: card.text,
      isRepeat: card.isRepeat
    });

    const lbl = document.createElement('p');
    lbl.className = 'picker-label';
    lbl.textContent = `Tap everyone who HAS done it (+${sips} ${sips === 1 ? w.sip : w.sips} each):`;
    els.eventInteractive.appendChild(lbl);

    const grid = document.createElement('div');
    grid.className = 'player-chip-grid';
    state.players.forEach((p) => {
      const tok = getTokenById(p.tokenId);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pick-player-btn';
      btn.setAttribute('aria-pressed', 'false');
      btn.innerHTML = `<span class="pick-mini-tok" style="background:${tok.bg}">${tok.svg}</span><span>${escapeHtml(p.name)}</span>`;
      btn.addEventListener('click', () => {
        if (selected.has(p.id)) {
          selected.delete(p.id);
          btn.classList.remove('is-selected');
          btn.setAttribute('aria-pressed', 'false');
        } else {
          selected.add(p.id);
          btn.classList.add('is-selected');
          btn.setAttribute('aria-pressed', 'true');
        }
      });
      grid.appendChild(btn);
    });
    els.eventInteractive.appendChild(grid);

    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'btn btn-primary';
    doneBtn.textContent = 'Apply Sips & Continue';
    doneBtn.addEventListener('click', () => {
      const guilty = state.players.filter((p) => selected.has(p.id));
      guilty.forEach((p) => (p.sips += sips));
      if (guilty.length > 0) {
        sfx.clink();
        addLog(`NHIE: ${guilty.map((p) => p.name).join(', ')} took ${sips} ${sips === 1 ? w.sip : w.sips}.`);
      } else {
        addLog(`NHIE: Angels at the table—nobody took a ${w.sip}!`);
      }
      saveState();
      finishEvent(() => advanceTurn());
    });
    els.eventActions.appendChild(doneBtn);
    openEventDialog();
  }

  function showSpotlightEvent(player, card) {
    const w = getDrinkWords();
    const sips = 2 * card.penaltyMultiplier;
    let pickedId = null;

    setupEventChrome({
      type: 'spotlight',
      badge: 'CALL OUT',
      owner: 'VOTE',
      title: 'On 3, Point At Who...',
      text: card.text,
      isRepeat: card.isRepeat
    });

    const lbl = document.createElement('p');
    lbl.className = 'picker-label';
    lbl.textContent = `Who got the most votes? (+${sips} ${w.sips})`;
    els.eventInteractive.appendChild(lbl);

    const grid = document.createElement('div');
    grid.className = 'player-chip-grid';
    const btns = [];

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = 'btn btn-primary';
    confirmBtn.disabled = true;
    confirmBtn.textContent = `Give ${sips} ${w.sips}`;

    state.players.forEach((p) => {
      const tok = getTokenById(p.tokenId);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pick-player-btn';
      btn.innerHTML = `<span class="pick-mini-tok" style="background:${tok.bg}">${tok.svg}</span><span>${escapeHtml(p.name)}</span>`;
      btn.addEventListener('click', () => {
        pickedId = p.id;
        btns.forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
        confirmBtn.disabled = false;
        confirmBtn.textContent = `${p.name} takes ${sips} ${w.sips}!`;
      });
      btns.push(btn);
      grid.appendChild(btn);
    });
    els.eventInteractive.appendChild(grid);

    confirmBtn.addEventListener('click', () => {
      const target = state.players.find((p) => p.id === pickedId);
      if (target) {
        target.sips += sips;
        sfx.clink();
        addLog(`Voted! ${target.name} took ${sips} ${w.sips} on Call Out.`);
      }
      saveState();
      finishEvent(() => advanceTurn());
    });
    els.eventActions.appendChild(confirmBtn);
    openEventDialog();
  }

  function showTeamDareEvent(player, card) {
    const w = getDrinkWords();
    const others = state.players.filter((p) => p.id !== player.id);
    const partner = others[Math.floor(Math.random() * others.length)] || player;
    const penalty = 2 * card.penaltyMultiplier;

    setupEventChrome({
      type: 'team',
      badge: 'TEAM DARE',
      owner: `${player.name} + ${partner.name}`,
      title: 'Dynamic Duo Challenge! 🤝',
      text: card.text,
      isRepeat: card.isRepeat
    });

    const failBtn = document.createElement('button');
    failBtn.type = 'button';
    failBtn.className = 'btn btn-danger';
    failBtn.textContent = `Failed (Both +${penalty} ${w.sips})`;
    failBtn.addEventListener('click', () => {
      player.sips += penalty;
      if (partner.id !== player.id) partner.sips += penalty;
      sfx.clink();
      addLog(`Team Dare failed: ${player.name} & ${partner.name} both took ${penalty} ${w.sips}.`);
      saveState();
      finishEvent(() => advanceTurn());
    });

    const passBtn = document.createElement('button');
    passBtn.type = 'button';
    passBtn.className = 'btn btn-primary';
    passBtn.autofocus = true;
    passBtn.textContent = 'Crushed It Together! ✓';
    passBtn.addEventListener('click', () => {
      player.daresDone += 1;
      if (partner.id !== player.id) partner.daresDone += 1;
      sfx.landGood();
      addLog(`${player.name} & ${partner.name} crushed a Team Dare!`);
      saveState();
      finishEvent(() => advanceTurn());
    });

    els.eventActions.append(failBtn, passBtn);
    openEventDialog();
  }

  function showWildCardEvent(player) {
    setupEventChrome({
      type: 'wild',
      badge: 'WILD RULE',
      owner: player.name,
      title: 'Create a Wild Rule! ⚡',
      text: `${player.name} gets to invent a new house rule that stays active for the rest of the game!`,
      isRepeat: false
    });

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'text-input';
    input.maxLength = 90;
    input.placeholder = 'Type your wild rule or tap an idea below...';
    input.autofocus = true;
    els.eventInteractive.appendChild(input);

    const chips = document.createElement('div');
    chips.className = 'quick-suggestions';
    shuffle(WILD_SUGGESTIONS)
      .slice(0, 4)
      .forEach((sugg) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sugg-chip';
        b.textContent = adaptText(sugg);
        b.addEventListener('click', () => {
          input.value = adaptText(sugg);
        });
        chips.appendChild(b);
      });
    els.eventInteractive.appendChild(chips);

    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'btn btn-secondary';
    skipBtn.textContent = 'Skip Rule';
    skipBtn.addEventListener('click', () => finishEvent(() => advanceTurn()));

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn btn-primary';
    saveBtn.textContent = 'Lock In Rule ⚡';
    saveBtn.addEventListener('click', () => {
      const val = input.value.trim();
      if (val) {
        state.houseRules.push(val);
        renderHouseRulesBar();
        addLog(`${player.name} added Wild Rule: "${val}"`);
        sfx.landGood();
        saveState();
      }
      finishEvent(() => advanceTurn());
    });

    els.eventActions.append(skipBtn, saveBtn);
    openEventDialog();
  }

  // ---------------- Built-in Interactive Mini-Games ----------------
  function stopMiniGameTimers() {
    if (quickdrawTimeout) {
      clearTimeout(quickdrawTimeout);
      quickdrawTimeout = null;
    }
    if (categoryInterval) {
      clearInterval(categoryInterval);
      categoryInterval = null;
    }
  }

  function showMiniGameEvent(player) {
    const mg = MINIGAMES[Math.floor(Math.random() * MINIGAMES.length)];
    const w = getDrinkWords();

    setupEventChrome({
      type: 'minigame',
      badge: 'MINI-GAME',
      owner: player.name,
      title: mg.name,
      text: adaptText(mg.desc),
      isRepeat: false
    });

    const box = document.createElement('div');
    box.className = 'minigame-box';
    els.eventInteractive.appendChild(box);

    if (mg.id === 'rps') {
      const others = state.players.filter((p) => p.id !== player.id);
      const rival = others[Math.floor(Math.random() * others.length)] || player;
      box.innerHTML = `<p style="font-weight:800;color:var(--neon-cyan)">${escapeHtml(player.name)} vs. ${escapeHtml(rival.name)}</p><p style="font-size:.86rem;color:var(--text-muted)">Tap ${escapeHtml(player.name)}’s move to throw!</p>`;

      const row = document.createElement('div');
      row.className = 'mg-choices';
      const moves = [
        { id: 'rock', icon: '🪨', label: 'Rock' },
        { id: 'paper', icon: '📄', label: 'Paper' },
        { id: 'scissors', icon: '✂️', label: 'Scissors' }
      ];
      const resultEl = document.createElement('div');
      resultEl.className = 'mg-result';
      resultEl.hidden = true;

      const contBtn = document.createElement('button');
      contBtn.type = 'button';
      contBtn.className = 'btn btn-primary';
      contBtn.textContent = 'Continue';
      contBtn.hidden = true;
      contBtn.addEventListener('click', () => finishEvent(() => advanceTurn()));

      moves.forEach((m) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'mg-choice-btn';
        b.innerHTML = `<span>${m.icon}</span><span>${m.label}</span>`;
        b.addEventListener('click', () => {
          const opp = moves[Math.floor(Math.random() * 3)];
          const won =
            (m.id === 'rock' && opp.id === 'scissors') ||
            (m.id === 'paper' && opp.id === 'rock') ||
            (m.id === 'scissors' && opp.id === 'paper');
          const tie = m.id === opp.id;
          row.querySelectorAll('button').forEach((x) => (x.disabled = true));
          resultEl.hidden = false;
          contBtn.hidden = false;

          if (tie) {
            player.sips += 1;
            rival.sips += 1;
            resultEl.textContent = `Draw! ${m.icon} vs ${opp.icon} — Both take 1 ${w.sip}!`;
            sfx.clink();
            addLog(`RPS Draw: ${player.name} & ${rival.name} both took 1 ${w.sip}.`);
          } else if (won) {
            rival.sips += 2;
            resultEl.classList.add('is-win');
            resultEl.textContent = `${m.icon} beats ${opp.icon}! ${rival.name} takes 2 ${w.sips}!`;
            sfx.landGood();
            addLog(`RPS: ${player.name} beat ${rival.name} (+2 ${w.sips}).`);
          } else {
            player.sips += 2;
            resultEl.classList.add('is-lose');
            resultEl.textContent = `${opp.icon} beats ${m.icon}! ${player.name} takes 2 ${w.sips}!`;
            sfx.buzz();
            addLog(`RPS: ${rival.name} beat ${player.name} (+2 ${w.sips}).`);
          }
          saveState();
        });
        row.appendChild(b);
      });

      box.append(row, resultEl);
      els.eventActions.appendChild(contBtn);
    } else if (mg.id === 'highlow') {
      const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
      const suits = [
        { s: '♠', red: false },
        { s: '♣', red: false },
        { s: '♥', red: true },
        { s: '♦', red: true }
      ];
      const baseVal = 2 + Math.floor(Math.random() * 9); // 2..10
      const baseSuit = suits[Math.floor(Math.random() * 4)];

      const cardEl = document.createElement('div');
      cardEl.className = `playing-card${baseSuit.red ? ' is-red' : ''}`;
      cardEl.textContent = `${ranks[baseVal]}${baseSuit.s}`;

      const resultEl = document.createElement('div');
      resultEl.className = 'mg-result';
      resultEl.hidden = true;

      const contBtn = document.createElement('button');
      contBtn.type = 'button';
      contBtn.className = 'btn btn-primary';
      contBtn.textContent = 'Continue';
      contBtn.hidden = true;
      contBtn.addEventListener('click', () => finishEvent(() => advanceTurn()));

      const choices = document.createElement('div');
      choices.style.display = 'grid';
      choices.style.gridTemplateColumns = '1fr 1fr';
      choices.style.gap = '10px';

      const makeGuessBtn = (dir, label) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn-secondary';
        b.textContent = label;
        b.addEventListener('click', () => {
          let nextVal = Math.floor(Math.random() * 13);
          if (nextVal === baseVal) nextVal = (baseVal + 1) % 13;
          const nextSuit = suits[Math.floor(Math.random() * 4)];
          cardEl.className = `playing-card${nextSuit.red ? ' is-red' : ''}`;
          cardEl.textContent = `${ranks[nextVal]}${nextSuit.s}`;
          choices.querySelectorAll('button').forEach((x) => (x.disabled = true));
          resultEl.hidden = false;
          contBtn.hidden = false;

          const correct = dir === 'high' ? nextVal > baseVal : nextVal < baseVal;
          if (correct) {
            resultEl.classList.add('is-win');
            resultEl.textContent = `Nailed it! You’re safe this round!`;
            sfx.landGood();
            addLog(`${player.name} won High/Low (${ranks[nextVal]}${nextSuit.s})!`);
          } else {
            player.sips += 2;
            resultEl.classList.add('is-lose');
            resultEl.textContent = `Wrong call! Take 2 ${w.sips}!`;
            sfx.buzz();
            addLog(`${player.name} missed High/Low (+2 ${w.sips}).`);
          }
          saveState();
        });
        return b;
      };

      choices.append(makeGuessBtn('low', '↓ Lower'), makeGuessBtn('high', '↑ Higher'));
      box.append(cardEl, choices, resultEl);
      els.eventActions.appendChild(contBtn);
    } else if (mg.id === 'quickdraw') {
      let stateQD = 'waiting'; // waiting | ready | done
      let startTime = 0;

      const pad = document.createElement('button');
      pad.type = 'button';
      pad.className = 'quickdraw-pad';
      pad.textContent = 'WAIT FOR GREEN...';

      const resultEl = document.createElement('div');
      resultEl.className = 'mg-result';
      resultEl.hidden = true;

      const contBtn = document.createElement('button');
      contBtn.type = 'button';
      contBtn.className = 'btn btn-primary';
      contBtn.textContent = 'Continue';
      contBtn.hidden = true;
      contBtn.addEventListener('click', () => finishEvent(() => advanceTurn()));

      quickdrawTimeout = setTimeout(() => {
        if (stateQD !== 'waiting') return;
        stateQD = 'ready';
        startTime = performance.now();
        pad.classList.add('is-ready');
        pad.textContent = 'TAP NOW!! ⚡';
        playTone(880, 0.14, 'triangle', 0.1);
      }, 1500 + Math.random() * 2300);

      pad.addEventListener('click', () => {
        if (stateQD === 'done') return;
        if (stateQD === 'waiting') {
          clearTimeout(quickdrawTimeout);
          stateQD = 'done';
          pad.disabled = true;
          pad.textContent = 'TOO EARLY! 🚨';
          player.sips += 2;
          resultEl.hidden = false;
          resultEl.classList.add('is-lose');
          resultEl.textContent = `False start! ${player.name} takes 2 ${w.sips}!`;
          contBtn.hidden = false;
          sfx.buzz();
          addLog(`${player.name} jumped early in Lightning Tap (+2 ${w.sips}).`);
          saveState();
        } else if (stateQD === 'ready') {
          const ms = Math.round(performance.now() - startTime);
          stateQD = 'done';
          pad.disabled = true;
          resultEl.hidden = false;
          contBtn.hidden = false;
          if (ms <= 450) {
            resultEl.classList.add('is-win');
            resultEl.textContent = `⚡ ${ms}ms! Reflex legend — you’re safe!`;
            sfx.landGood();
            addLog(`${player.name} reacted in ${ms}ms (Lightning Tap safe)!`);
          } else {
            player.sips += 2;
            resultEl.classList.add('is-lose');
            resultEl.textContent = `${ms}ms (need ≤ 450ms) — Take 2 ${w.sips}!`;
            sfx.buzz();
            addLog(`${player.name} reacted in ${ms}ms (+2 ${w.sips}).`);
          }
          saveState();
        }
      });

      box.append(pad, resultEl);
      els.eventActions.appendChild(contBtn);
    } else {
      // Speed Category Rush
      const cat = adaptText(DECKS.categories[Math.floor(Math.random() * DECKS.categories.length)]);
      let left = 15;
      const catEl = document.createElement('p');
      catEl.style.fontWeight = '900';
      catEl.style.fontSize = '1.15rem';
      catEl.style.color = 'var(--neon-gold)';
      catEl.textContent = `“${cat}”`;

      const timerEl = document.createElement('div');
      timerEl.className = 'timer-big';
      timerEl.textContent = '15';

      const startBtn = document.createElement('button');
      startBtn.type = 'button';
      startBtn.className = 'btn btn-info';
      startBtn.textContent = 'Start 15s Timer ▶';

      startBtn.addEventListener('click', () => {
        startBtn.disabled = true;
        categoryInterval = setInterval(() => {
          left--;
          timerEl.textContent = String(Math.max(0, left));
          if (left <= 3 && left > 0) playTone(600, 0.08, 'triangle', 0.07);
          if (left <= 0) {
            clearInterval(categoryInterval);
            categoryInterval = null;
            timerEl.textContent = 'TIME!';
            sfx.buzz();
          }
        }, 1000);
      });

      const failBtn = document.createElement('button');
      failBtn.type = 'button';
      failBtn.className = 'btn btn-danger';
      failBtn.textContent = `Buzzed Out (+2 ${w.sips})`;
      failBtn.addEventListener('click', () => {
        player.sips += 2;
        addLog(`${player.name} ran out on category "${cat}" (+2 ${w.sips}).`);
        saveState();
        finishEvent(() => advanceTurn());
      });

      const passBtn = document.createElement('button');
      passBtn.type = 'button';
      passBtn.className = 'btn btn-primary';
      passBtn.textContent = 'Survived! ✓';
      passBtn.addEventListener('click', () => {
        sfx.landGood();
        addLog(`${player.name} survived category "${cat}"!`);
        saveState();
        finishEvent(() => advanceTurn());
      });

      box.append(catEl, timerEl, startBtn);
      els.eventActions.append(failBtn, passBtn);
    }

    openEventDialog();
  }

  // ---------------- Turn Progression & Victory ----------------
  function advanceTurn() {
    if (state.phase === 'finished') return;
    state.currentIndex = (state.currentIndex + 1) % state.players.length;
    if (state.currentIndex === 0) state.round += 1;
    state.phase = 'ready';
    renderTokens();
    updateTurnHUD();
    saveState();
    startSpeedTimerIfNeeded();
  }

  function celebrateWinner(winner) {
    state.phase = 'finished';
    state.winnerId = winner.id;
    stopSpeedTimer();
    sfx.win();
    addLog(`👑 ${winner.name} reached the Tipsy Crown and WON!`);
    saveState();
    renderStandings();

    const w = getDrinkWords();
    els.winnerTitle.textContent = `${winner.name} Wins!`;
    els.winnerSubtitle.textContent = `Claimed the Tipsy Crown in Round ${state.round} with ${winner.sips} ${winner.sips === 1 ? w.sip : w.sips} and ${winner.daresDone} dare${winner.daresDone === 1 ? '' : 's'} conquered!`;

    // Party Awards
    const mostSips = [...state.players].sort((a, b) => b.sips + b.shots * 2 - (a.sips + a.shots * 2))[0];
    const mostDares = [...state.players].sort((a, b) => b.daresDone - a.daresDone)[0];
    const mostTruths = [...state.players].sort((a, b) => b.truthsDone - a.truthsDone)[0];
    const survivor = [...state.players].sort((a, b) => a.sips + a.shots * 2 - (b.sips + b.shots * 2))[0];

    els.winnerAwards.innerHTML = `
      <div class="award-card">
        <small>🍹 ${state.settings.drinkMode === 'mocktail' ? 'Hydration Hero' : 'Sip Magnet'}</small>
        <strong>${escapeHtml(mostSips.name)}</strong>
        <span>${mostSips.sips} ${w.sips}, ${mostSips.shots} ${w.shots}</span>
      </div>
      <div class="award-card">
        <small>🔥 Daredevil</small>
        <strong>${escapeHtml(mostDares.name)}</strong>
        <span>${mostDares.daresDone} dare${mostDares.daresDone === 1 ? '' : 's'} nailed</span>
      </div>
      <div class="award-card">
        <small>💬 Truth Royalty</small>
        <strong>${escapeHtml(mostTruths.name)}</strong>
        <span>${mostTruths.truthsDone} confession${mostTruths.truthsDone === 1 ? '' : 's'}</span>
      </div>
      <div class="award-card">
        <small>🛡️ Smooth Operator</small>
        <strong>${escapeHtml(survivor.name)}</strong>
        <span>Only ${survivor.sips} ${w.sips} taken</span>
      </div>
    `;

    launchConfetti();
    els.winnerDialog.showModal();
  }

  function launchConfetti() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = els.confetti;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#ffe066', '#ff4d94', '#00e5ff', '#4dffb5', '#b17aff', '#ff922b'];
    const pieces = Array.from({ length: 130 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.5,
      w: 7 + Math.random() * 7,
      h: 5 + Math.random() * 9,
      vx: (Math.random() - 0.5) * 4,
      vy: 2.5 + Math.random() * 4.5,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.16,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let frames = 0;
    if (confettiRAF) cancelAnimationFrame(confettiRAF);

    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      frames++;
      if (frames < 220) {
        confettiRAF = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    tick();
  }

  // ---------------- Log & Wild Rule Dialogs ----------------
  function openLogDialog() {
    stopSpeedTimer();
    const w = getDrinkWords();
    els.statsTableBody.innerHTML = '';
    state.players.forEach((p) => {
      const tok = getTokenById(p.tokenId);
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>
          <div style="display:flex;align-items:center;gap:8px;font-weight:800">
            <span class="pick-mini-tok" style="background:${tok.bg}">${tok.svg}</span>
            <span>${escapeHtml(p.name)}</span>
          </div>
        </td>
        <td>${p.pos + 1}/${state.board.length}</td>
        <td>${p.sips}</td>
        <td>${p.shots}</td>
        <td>${p.daresDone}</td>
      `;
      els.statsTableBody.appendChild(tr);
    });

    els.eventLogList.innerHTML = '';
    if (state.logs.length === 0) {
      els.eventLogList.innerHTML = `<li>No events yet — roll that die!</li>`;
    } else {
      state.logs.slice(0, 20).forEach((entry) => {
        const li = document.createElement('li');
        li.textContent = `[R${entry.round}] ${entry.text}`;
        els.eventLogList.appendChild(li);
      });
    }
    els.thSips.textContent = w.Sips;
    els.thShots.textContent = w.Shots;
    els.logDialog.showModal();
  }

  function openWildDialog() {
    stopSpeedTimer();
    els.wildRuleInput.value = '';
    els.wildQuickChips.innerHTML = '';
    shuffle(WILD_SUGGESTIONS)
      .slice(0, 4)
      .forEach((s) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sugg-chip';
        b.textContent = adaptText(s);
        b.addEventListener('click', () => {
          els.wildRuleInput.value = adaptText(s);
        });
        els.wildQuickChips.appendChild(b);
      });
    els.wildDialog.showModal();
  }

  function returnToSetup() {
    stopSpeedTimer();
    state.screen = 'setup';
    els.gameView.hidden = true;
    els.setupView.hidden = false;
    els.btnAddRule.hidden = true;
    els.btnOpenLog.hidden = true;
    els.btnReturnSetup.hidden = true;
    els.headerModeTag.textContent = 'Party Board Game';
    checkSavedBanner();
    renderSetupPlayers();
  }

  function checkSavedBanner() {
    const saved = loadSavedState();
    els.btnResumeGame.hidden = !(saved && saved.activeGame && Array.isArray(saved.players) && saved.players.length >= 2);
  }

  // ---------------- Event Wiring ----------------
  function init() {
    // Load persisted preferences if available
    const saved = loadSavedState();
    if (saved && saved.settings) {
      state.settings.soundOn = saved.settings.soundOn !== false;
    }
    updateSoundButton();

    // Setup listeners
    document.querySelectorAll('input[name="gameMode"]').forEach((r) => {
      r.addEventListener('change', () => {
        const { isCouples } = getSetupBounds();
        if (isCouples && state.setupPlayers.length > 4) {
          state.setupPlayers = state.setupPlayers.slice(0, 4);
        }
        renderSetupPlayers();
      });
    });

    els.btnAddPlayer.addEventListener('click', addSetupPlayer);
    els.btnRandomizeOrder.addEventListener('click', () => {
      state.setupPlayers = shuffle(state.setupPlayers);
      renderSetupPlayers();
      playTone(620, 0.08, 'triangle', 0.06);
    });
    els.setupForm.addEventListener('submit', startNewGameFromSetup);
    els.btnResumeGame.addEventListener('click', resumeSavedGame);

    // Header actions
    els.btnSoundToggle.addEventListener('click', () => {
      state.settings.soundOn = !state.settings.soundOn;
      updateSoundButton();
      saveState();
    });
    els.btnOpenRules.addEventListener('click', () => {
      stopSpeedTimer();
      els.rulesDialog.showModal();
    });
    els.btnOpenLog.addEventListener('click', openLogDialog);
    els.btnAddRule.addEventListener('click', openWildDialog);
    els.btnReturnSetup.addEventListener('click', returnToSetup);

    // Wild rule save
    els.btnSaveWildRule.addEventListener('click', () => {
      const val = els.wildRuleInput.value.trim();
      if (val) {
        state.houseRules.push(val);
        renderHouseRulesBar();
        addLog(`New House Rule added: "${val}"`);
        sfx.landGood();
        saveState();
      }
      closeDialogAnimated(els.wildDialog);
    });

    // Close dialog helper buttons
    document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = document.getElementById(btn.dataset.closeDialog);
        if (d) closeDialogAnimated(d);
      });
    });

    // Clean dialog close lifecycle + restart Speed Run timer when safe
    [els.eventDialog, els.wildDialog, els.logDialog, els.rulesDialog, els.winnerDialog].forEach((d) => {
      d.addEventListener('close', () => {
        d.returnValue = '';
        if (state.screen === 'game' && state.phase === 'ready') {
          startSpeedTimerIfNeeded();
        }
      });
      d.addEventListener('cancel', (ev) => {
        if (d === els.eventDialog || d === els.winnerDialog) {
          ev.preventDefault(); // Force resolving active card / winner action
          return;
        }
        ev.preventDefault();
        closeDialogAnimated(d);
      });
    });

    // Dice roll triggers
    els.btnRollDice.addEventListener('click', rollDice);
    els.btnRollCta.addEventListener('click', rollDice);

    // Winner buttons
    els.btnPlayAgain.addEventListener('click', () => {
      closeDialogAnimated(els.winnerDialog).then(() => {
        state.players.forEach((p) => {
          p.pos = 0;
          p.sips = 0;
          p.shots = 0;
          p.daresDone = 0;
          p.truthsDone = 0;
          p.penalties = 0;
          p.timeouts = 0;
        });
        state.currentIndex = 0;
        state.round = 1;
        state.phase = 'ready';
        state.houseRules = [];
        state.logs = [];
        state.winnerId = null;
        addLog('Rematch started! Fresh glasses everyone!');
        renderHouseRulesBar();
        renderTokens();
        updateTurnHUD();
        saveState();
        startSpeedTimerIfNeeded();
      });
    });

    els.btnWinnerSetup.addEventListener('click', () => {
      closeDialogAnimated(els.winnerDialog).then(returnToSetup);
    });

    // Keyboard shortcut: Space or R rolls when on board with no open dialog
    document.addEventListener('keydown', (e) => {
      if (state.screen !== 'game' || state.phase !== 'ready' || anyDialogOpen()) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      if (e.key === ' ' || e.key.toLowerCase() === 'r') {
        e.preventDefault();
        rollDice();
      }
    });

    // Keep board SVG path & token positions accurate on resize (instant sync via ResizeObserver + column reflow)
    let lastCols = getGridColumns();
    let resizeTimer;
    const handleBoardResize = () => {
      if (state.screen !== 'game') return;
      const nextCols = getGridColumns();
      if (nextCols !== lastCols) {
        lastCols = nextCols;
        buildBoardDOM();
      } else {
        drawBoardPath();
        renderTokens();
        highlightActiveTile();
      }
    };

    window.addEventListener('resize', () => {
      if (state.screen !== 'game') return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(handleBoardResize, 50);
    });

    if ('ResizeObserver' in window && els.boardGrid) {
      let roRaf = null;
      const ro = new ResizeObserver(() => {
        if (state.screen !== 'game') return;
        if (roRaf) cancelAnimationFrame(roRaf);
        roRaf = requestAnimationFrame(() => {
          const nextCols = getGridColumns();
          if (nextCols !== lastCols) {
            lastCols = nextCols;
            buildBoardDOM();
          } else {
            drawBoardPath();
            renderTokens();
          }
        });
      });
      ro.observe(els.boardGrid);
    }

    renderSetupPlayers();
    checkSavedBanner();
  }

  function updateSoundButton() {
    els.btnSoundToggle.setAttribute('aria-pressed', String(state.settings.soundOn));
    els.soundIcon.textContent = state.settings.soundOn ? '🔊' : '🔇';
    els.soundLabel.textContent = state.settings.soundOn ? 'SFX' : 'Mute';
  }

  init();
})();
