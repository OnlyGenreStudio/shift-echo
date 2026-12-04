import { Game, LEVELS, validateLevels } from './game.js';
import { Renderer } from './render.js';
import { AudioManager } from './audio.js';

/* Runtime error ledger for QA; harmless in production. */
window.__errs = [];
window.addEventListener('error', (e) => window.__errs.push(String(e.message || e.error)));
window.addEventListener('unhandledrejection', (e) => window.__errs.push(String(e.reason)));

/* Release self-check: fail loudly during development, never in front of a player. */
if (typeof window !== 'undefined' && window.location.search.includes('debug')) {
  const report = validateLevels();
  console.table(report);
  if (report.some((r) => !r.ok)) console.error('LEVEL VALIDATION FAILED', report);
}

const canvas = document.getElementById('game');
const audio = new AudioManager();
const game = new Game(LEVELS, {});
const renderer = new Renderer(canvas, game);

const $ = (id) => document.getElementById(id);
const ui = {
  hud: $('hud'),
  roomNo: $('roomNo'),
  roomName: $('roomName'),
  phaseLabel: $('phaseLabel'),
  phaseDot: $('phaseDot'),
  routeLabel: $('routeLabel'),
  fragCount: $('fragCount'),
  objective: $('objective'),
  objectiveText: $('objectiveText'),
  controlsHint: $('controlsHint'),
  toast: $('toast'),
  title: $('titleScreen'),
  how: $('howScreen'),
  credits: $('creditsScreen'),
  complete: $('completeScreen'),
  fade: $('fade'),
  muteBtn: $('muteBtn'),
  restartBtn: $('restartBtn'),
  soundState: $('soundState'),
  finalFrags: $('finalFrags'),
  finalTime: $('finalTime'),
  coach: $('coach'),
  coachIndex: $('coachIndex'),
  coachRoom: $('coachRoom'),
  coachTitle: $('coachTitle'),
  coachBody: $('coachBody'),
  coachKey: $('coachKey'),
  coachHide: $('coachHide'),
};

const progress = {
  started: false,
  inGame: false,
  finished: false,
  fragments: new Set(),
  startTime: 0,
  finishTime: 0,
  transitioning: false,
  backTarget: 'title',
  hintStage: 0,
  guideHidden: false,
};

const guide = {
  override: null,
  overrideUntil: 0,
  lastKey: '',
};

let toastTimer = 0;
const demoMode = new URLSearchParams(window.location.search).has('demo');

function showToast(text, ms = 3400) {
  if (demoMode) return;
  ui.toast.textContent = text;
  ui.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ui.toast.classList.add('hidden'), ms);
}

/* ── Live onboarding guide ───────────────────────────── */

const ROOM_GUIDE = [
  'Every step is recorded in both realities.',
  'The echo plan has different walls here — the long way is the remembered way.',
  'Your echo can hold the cyan plate. You must hold the brass plate at the same time.',
  'Your echo must pass both glyphs before it stops. Then you take the brass plate.',
];

function echoPlate() {
  return game.plates.find((p) => p.reality === 'echo') || null;
}

function guideTarget() {
  const plate = echoPlate();
  const onPlate = plate && game.route.length > 0 && game.player.x === plate.x && game.player.y === plate.y;

  if (game.echo.replaying) {
    return { x: game.echo.x, y: game.echo.y, label: 'ECHO', kind: 'echo' };
  }
  if (game.echo.active) {
    const glyph = game.glyphs.find((g) => !g.active);
    if (glyph) return { x: glyph.x, y: glyph.y, label: 'GLYPH', kind: 'echo' };
    const brass = game.plates.find((p) => p.reality === 'material' && !p.pressed);
    if (brass) return { x: brass.x, y: brass.y, label: 'BRASS PLATE', kind: 'brass' };
    return { x: game.exit.x, y: game.exit.y, label: 'EXIT', kind: 'exit' };
  }
  if (onPlate) return { x: plate.x, y: plate.y, label: 'PRESS SHIFT', kind: 'action' };
  if (plate) return { x: plate.x, y: plate.y, label: 'IMPRINT', kind: 'echo' };
  return { x: game.exit.x, y: game.exit.y, label: 'EXIT', kind: 'exit' };
}

function currentGuide() {
  const plate = echoPlate();
  const onPlate = plate && game.route.length > 0 && game.player.x === plate.x && game.player.y === plate.y;
  const target = guideTarget();
  const now = performance.now();

  if (guide.override && now < guide.overrideUntil) {
    return { ...guide.override, target };
  }
  if (guide.override) guide.override = null;

  if (game.echo.replaying) {
    return {
      n: '03',
      title: 'Watch your echo walk',
      body: 'It is retracing the exact route you recorded. When it stops, it will stay there and hold what it finds.',
      key: '',
      tone: '',
      target,
    };
  }

  if (game.echo.active) {
    if (game.glyphs.some((g) => !g.active)) {
      return {
        n: '04',
        title: 'Reach the next glyph',
        body: 'Your echo still has memory to give. Follow the beacon to the remaining glyph.',
        key: 'WASD',
        keyLabel: 'MOVE',
        tone: '',
        target,
      };
    }
    if (game.plates.some((p) => p.reality === 'material' && !p.pressed)) {
      return {
        n: '04',
        title: 'Now take the brass plate',
        body: 'Your echo is holding the cyan side. Stand on the brass plate so the door has both.',
        key: 'WASD',
        keyLabel: 'MOVE',
        tone: '',
        target,
      };
    }
    return {
      n: '05',
      title: 'Walk through the arch',
      body: 'The door stays open. Follow the beacon to the brass arch and finish the room.',
      key: 'WASD',
      keyLabel: 'MOVE',
      tone: '',
      target,
    };
  }

  if (onPlate) {
    return {
      n: '03',
      title: 'Press SHIFT to release your echo',
      body: 'You are standing on the imprint. Send the route you just recorded into the echo reality.',
      key: 'SHIFT',
      keyLabel: 'RELEASE',
      tone: 'action',
      target,
    };
  }

  if (game.route.length > 0) {
    return {
      n: '02',
      title: 'Reach the cyan imprint',
      body: `${ROOM_GUIDE[game.levelIndex]} Follow the beacon to the cyan ring.`,
      key: 'WASD',
      keyLabel: 'MOVE',
      tone: '',
      target,
    };
  }

  return {
    n: '01',
    title: 'Walk to the cyan imprint',
    body: `${ROOM_GUIDE[game.levelIndex]} Use WASD or the arrow keys — your route records itself.`,
    key: 'WASD',
    keyLabel: 'MOVE',
    tone: '',
    target,
  };
}

function updateGuide(force = false) {
  if (!progress.inGame) {
    ui.coach.classList.add('hidden');
    document.body.classList.remove('guide-on');
    renderer.guide = null;
    return;
  }

  const g = currentGuide();
  const visible = !progress.guideHidden;
  ui.coach.classList.toggle('hidden', !visible);
  document.body.classList.toggle('guide-on', visible);
  renderer.guide = visible ? { target: g.target, shiftPrompt: g.tone === 'action' } : null;

  const target = g.target;
  const key = [
    game.levelIndex, g.n, g.title, g.body, g.key, g.tone,
    target ? `${target.x},${target.y},${target.label},${target.kind}` : '',
  ].join('|');
  if (!force && key === guide.lastKey) return;
  guide.lastKey = key;

  ui.coachIndex.textContent = g.n;
  ui.coachRoom.textContent = `${game.level.numeral} · ${game.level.name}`;
  ui.coachTitle.textContent = g.title;
  ui.coachBody.textContent = g.body;
  ui.coachKey.innerHTML = g.key ? `<kbd>${g.key}</kbd><span>${g.keyLabel || ''}</span>` : '';
  ui.coach.classList.toggle('is-action', g.tone === 'action');
  ui.coach.classList.toggle('is-warn', g.tone === 'warn');
}

function setGuideOverride(title, body, tone = 'warn', ms = 2300) {
  guide.override = { n: '!', title, body, key: '', keyLabel: '', tone };
  guide.overrideUntil = performance.now() + ms;
  updateGuide(true);
}

function setCoachVisible(on) {
  if (!on) {
    ui.coach.classList.add('hidden');
    document.body.classList.remove('guide-on');
    renderer.guide = null;
    return;
  }
  updateGuide(true);
}

function setScreen(name) {
  for (const key of ['title', 'how', 'credits', 'complete']) {
    ui[key].classList.toggle('hidden', key !== name);
  }
  const playing = name === null;
  ui.hud.classList.toggle('hidden', !playing);
  ui.objective.classList.toggle('hidden', !playing);
  ui.controlsHint.classList.toggle('hidden', !playing);
  if (!playing) {
    ui.toast.classList.add('hidden');
  }
  setCoachVisible(playing);
}

function closeScreens() {
  for (const key of ['title', 'how', 'credits', 'complete']) ui[key].classList.add('hidden');
  ui.hud.classList.remove('hidden');
  ui.objective.classList.remove('hidden');
  ui.controlsHint.classList.remove('hidden');
  setCoachVisible(progress.inGame);
}

function fadeTo(callback) {
  ui.fade.classList.add('on');
  setTimeout(() => {
    callback();
    requestAnimationFrame(() => ui.fade.classList.remove('on'));
  }, 420);
}

function snapCamera() {
  renderer.visual.x = game.player.x;
  renderer.visual.y = game.player.y;
  renderer.visual.ex = game.echo.x;
  renderer.visual.ey = game.echo.y;
  renderer.lastLevel = game.levelIndex;
  renderer._layout();
}

function updateHud() {
  if (!progress.inGame) return;
  const lv = game.level;
  ui.roomNo.textContent = lv.numeral;
  ui.roomName.textContent = lv.name;
  ui.routeLabel.textContent = `${game.route.length} ${game.route.length === 1 ? 'STEP' : 'STEPS'} RECORDED`;
  const hasEcho = game.echo.active;
  ui.phaseDot.classList.toggle('echo-active', hasEcho);
  ui.phaseLabel.textContent = game.echo.replaying ? 'ECHO REPLAYING' : hasEcho ? 'ECHO PRESENT' : 'MATERIAL PRESENT';
  ui.fragCount.textContent = `${progress.fragments.size} / 4`;
  ui.objectiveText.textContent = lv.objective;
  updateGuide();
}

function startRoom(index) {
  game.start(index);
  progress.started = true;
  progress.inGame = true;
  progress.finished = false;
  progress.hintStage = 0;
  progress.transitioning = false;
  guide.override = null;
  guide.overrideUntil = 0;
  guide.lastKey = '';
  setScreen(null);
  snapCamera();
  updateHud();
  audio.play('room');
}

function startRun() {
  audio.init();
  progress.fragments = new Set();
  progress.startTime = performance.now();
  progress.finishTime = 0;
  progress.finished = false;
  closeScreens();
  fadeTo(() => startRoom(0));
}

function goTitle() {
  progress.inGame = false;
  progress.finished = false;
  setScreen('title');
  ui.soundState.textContent = audio.muted ? 'SOUND OFF' : 'SOUND ON';
}

function completeRoom() {
  if (progress.transitioning) return;
  progress.transitioning = true;
  const isLast = game.levelIndex >= LEVELS.length - 1;
  renderer.effect('win', {});
  audio.play('win');
  showToast(isLast ? 'The archive is whole again.' : 'Room remembered.', 2500);
  setTimeout(() => {
    if (isLast) {
      progress.finished = true;
      progress.finishTime = performance.now();
      progress.inGame = false;
      fadeTo(() => {
        ui.hud.classList.add('hidden');
        ui.objective.classList.add('hidden');
        ui.controlsHint.classList.add('hidden');
        ui.finalFrags.textContent = `${progress.fragments.size} / 4`;
        const secs = Math.max(1, Math.round((progress.finishTime - progress.startTime) / 1000));
        ui.finalTime.textContent = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
        setScreen('complete');
        ui.toast.classList.add('hidden');
      });
    } else {
      fadeTo(() => startRoom(game.levelIndex + 1));
    }
  }, 1600);
}

/* ── Game events ─────────────────────────────────────── */

Object.assign(game.events, {
  roomStart() {},
  step({ x, y }) {
    audio.play('step');
    guide.override = null;
    guide.overrideUntil = 0;
    updateGuide(true);
  },
  blocked({ x, y, reason }) {
    if (reason === 'fracture') {
      audio.play('fracture');
      renderer.effect('fracture', { x, y });
      setGuideOverride(
        'The realities disagree',
        'That tile is solid in the echo plan — your echo could not follow. Try another direction; the cyan beacon shows where you need to go.',
        'warn',
        2700
      );
    } else if (reason === 'limit') {
      audio.play('blocked');
      setGuideOverride('This memory is full', 'Release your echo with SHIFT, or refocus the room with R.', 'warn', 2300);
    } else {
      audio.play('blocked');
      setGuideOverride('That is a wall', 'Look for the open floor. The cyan beacon marks your target.', 'warn', 1600);
    }
  },
  shift({ path }) {
    audio.play('shift');
    renderer.effect('shift', { x: game.player.x, y: game.player.y });
    guide.override = null;
    updateGuide(true);
  },
  shiftBlocked({ reason }) {
    audio.play('blocked');
    if (reason === 'empty') {
      setGuideOverride('No route recorded yet', 'Take a few steps first. Every step is remembered automatically.', 'warn', 2400);
    }
    if (reason === 'fracture') {
      setGuideOverride('The echo cannot follow this route', 'One of your steps does not exist in the echo plan. Press R to refocus, then try a different way.', 'warn', 2800);
    }
  },
  echoStep() {
    audio.play('echoStep');
  },
  echoRest({ x, y }) {
    audio.play('echoRest');
    const onPlate = game.plates.some((p) => p.reality === 'echo' && p.x === x && p.y === y);
    if (onPlate) showToast('Your echo holds the imprint.', 2400);
    updateGuide(true);
  },
  plate({ plate }) {
    audio.play('plate');
    renderer.effect('plate', { x: plate.x, y: plate.y, color: plate.reality === 'echo' ? '#9ff0ea' : '#e0b477' });
    updateGuide(true);
  },
  door() {
    audio.play('door');
    setTimeout(() => renderer.effect('door', { x: game.doors.find((d) => d.anim > 0)?.x ?? 0, y: game.doors.find((d) => d.anim > 0)?.y ?? 0 }), 80);
    showToast('A door remembers how to open.', 2200);
    updateGuide(true);
  },
  glyph() {
    audio.play('glyph');
    const active = game.glyphs.filter((g) => g.active).length;
    showToast(`Glyph remembered — ${active} / ${game.glyphs.length}.`, 2000);
    updateGuide(true);
  },
  fragment({ fragment }) {
    progress.fragments.add(fragment.id + '-' + game.levelIndex);
    audio.play('fragment');
    showToast(`${fragment.text}  ·  Optional memory. It never blocks the path.`, 5200);
  },
  win() {
    completeRoom();
  },
});

/* ── Input ───────────────────────────────────────────── */

const keyDirs = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
};

let heldOrder = [];
let repeatAt = 0;
const REPEAT_START = 185;
const REPEAT_RATE = 108;

function activeDir() {
  if (!heldOrder.length) return null;
  return keyDirs[heldOrder[heldOrder.length - 1]] || null;
}

window.addEventListener('keydown', (e) => {
  const key = e.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(key)) {
    if (key !== 'Tab') e.preventDefault();
  }
  audio.init();

  if (key === 'm' || key === 'M') {
    const muted = audio.toggle();
    ui.muteBtn.textContent = muted ? 'SOUND OFF' : 'SOUND ON';
    ui.soundState.textContent = ui.muteBtn.textContent;
    return;
  }

  if (!progress.inGame || progress.transitioning) {
    if (ui.title.classList.contains('hidden') === false) {
      if (key === 'Enter' || key === ' ') startRun();
    } else if (!ui.complete.classList.contains('hidden')) {
      if (key === 'Enter') startRun();
    } else if (!ui.how.classList.contains('hidden') || !ui.credits.classList.contains('hidden')) {
      if (key === 'Escape') closeOverlay();
    }
    return;
  }

  if (key === 'h' || key === 'H') {
    progress.guideHidden = !progress.guideHidden;
    setCoachVisible(!progress.guideHidden);
    audio.play('ui');
    updateHud();
    return;
  }
  if (key === 'r' || key === 'R') {
    game.reset();
    guide.override = null;
    guide.overrideUntil = 0;
    snapCamera();
    updateHud();
    audio.play('undo');
    showToast('Room refocused. The archive forgets with you.', 2200);
    return;
  }
  if (key === 'Backspace' || key === 'z' || key === 'Z') {
    if (game.undo()) {
      guide.override = null;
      guide.overrideUntil = 0;
      audio.play('undo');
      snapCamera();
      updateHud();
    }
    return;
  }
  if (key === 'Shift') {
    if (!e.repeat) game.shift();
    return;
  }
  if (keyDirs[key]) {
    if (!heldOrder.includes(key)) heldOrder.push(key);
    repeatAt = performance.now() + REPEAT_START;
    const d = keyDirs[key];
    game.move(d[0], d[1]);
    updateHud();
  }
});

window.addEventListener('keyup', (e) => {
  heldOrder = heldOrder.filter((k) => k !== e.key);
  if (heldOrder.length) repeatAt = performance.now() + REPEAT_RATE;
});

window.addEventListener('blur', () => { heldOrder = []; });

function updateRepeat(now) {
  if (!progress.inGame || progress.transitioning) return;
  if (!heldOrder.length || game.completed) return;
  if (now >= repeatAt) {
    const d = activeDir();
    if (d) game.move(d[0], d[1]);
    repeatAt = now + REPEAT_RATE;
    updateHud();
  }
}

/* ── UI wiring ───────────────────────────────────────── */

$('startBtn').addEventListener('click', () => startRun());
$('howBtn').addEventListener('click', () => {
  audio.init();
  audio.play('ui');
  progress.backTarget = 'title';
  setScreen('how');
});
$('creditsBtn').addEventListener('click', () => {
  audio.init();
  audio.play('ui');
  progress.backTarget = 'title';
  setScreen('credits');
});
$('creditsEndBtn').addEventListener('click', () => {
  progress.backTarget = 'complete';
  setScreen('credits');
});
$('againBtn').addEventListener('click', () => startRun());

function closeOverlay() {
  audio.play('ui');
  if (progress.backTarget === 'complete') {
    setScreen('complete');
    ui.hud.classList.add('hidden');
    ui.objective.classList.add('hidden');
    ui.controlsHint.classList.add('hidden');
  } else {
    goTitle();
  }
}

document.querySelectorAll('[data-back]').forEach((btn) => btn.addEventListener('click', closeOverlay));

ui.muteBtn.addEventListener('click', () => {
  audio.init();
  const muted = audio.toggle();
  ui.muteBtn.textContent = muted ? 'SOUND OFF' : 'SOUND ON';
  ui.soundState.textContent = ui.muteBtn.textContent;
});

ui.restartBtn.addEventListener('click', () => {
  if (!progress.inGame || progress.transitioning) return;
  game.reset();
  guide.override = null;
  guide.overrideUntil = 0;
  snapCamera();
  updateHud();
  audio.play('undo');
  showToast('Room refocused.', 1800);
});

ui.coachHide.addEventListener('click', () => {
  progress.guideHidden = true;
  setCoachVisible(false);
  updateHud();
  audio.play('ui');
});

window.addEventListener('pointerdown', () => audio.init(), { once: true });

/* ── Loop ────────────────────────────────────────────── */

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  renderer.update(dt);
  renderer.render();
  updateRepeat(now);
  if (progress.inGame) updateHud();
  requestAnimationFrame(frame);
}

goTitle();
snapCamera();
window.__shift = { game, progress, audio, renderer, startRun };

/* Deterministic screenshot harness: ?demo=echo | other | weight | convergence */
const demo = new URLSearchParams(window.location.search).get('demo');
if (demo) {
  const roomByDemo = { echo: 0, other: 1, weight: 2, convergence: 3 };
  const room = roomByDemo[demo] ?? 0;
  const level = LEVELS[room];
  progress.started = true;
  progress.inGame = true;
  progress.startTime = performance.now();
  closeScreens();
  startRoom(room);
  ui.toast.classList.add('hidden');
  setTimeout(() => {
    const vec = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    for (const dir of level.solution) {
      const v = vec[dir];
      game.move(v[0], v[1]);
    }
    game.shift();
    for (let i = 0; i < 500 && game.echo.replaying; i++) game.update(0.05);
    for (let i = 0; i < 24; i++) game.update(0.05);
    const staging = { echo: ['right', 2], other: ['down', 3], weight: ['down', 2], convergence: ['left', 2] }[demo];
    if (staging) {
      for (let i = 0; i < staging[1]; i++) {
        const v = vec[staging[0]];
        game.move(v[0], v[1]);
      }
    }
    renderer.visual.x = game.player.x;
    renderer.visual.y = game.player.y;
    renderer.visual.ex = game.echo.x;
    renderer.visual.ey = game.echo.y;
    updateHud();
  }, 400);
}

requestAnimationFrame(frame);
