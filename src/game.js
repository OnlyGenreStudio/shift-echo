/**
 * SHIFT//ECHO — authoritative game logic.
 * Pure deterministic state. No rendering, no DOM, no audio.
 * Rendering and input are consumers of this module only.
 */

export const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const ECHO_STEP_MS = 72;

export const LEVELS = [
  {
    id: 'level01',
    numeral: 'I',
    name: 'FIRST TRACE',
    subtitle: 'The archive remembers the shape of a step.',
    intro: 'Walk. Your path is being remembered.',
    objective: 'End on the cyan imprint, then press SHIFT.',
    hint: 'Your echo can only walk where both realities agree.',
    material: [
      '#############',
      '#...........#',
      '#.....#.....#',
      '#.....#.....#',
      '#.....#.....#',
      '#.....#.....#',
      '#...........#',
      '#........D..#',
      '#############',
    ],
    echo: [
      '#############',
      '#...........#',
      '#.....#.....#',
      '#.....#.....#',
      '#.....#.....#',
      '#.....#.....#',
      '#...........#',
      '#...........#',
      '#############',
    ],
    anchor: { x: 2, y: 3 },
    exit: { x: 11, y: 7 },
    plates: [{ id: 'e1', reality: 'echo', x: 6, y: 7 }],
    doors: [{ x: 9, y: 7, requires: ['e1'] }],
    glyphs: [],
    fragments: [{ x: 3, y: 7, text: 'A receipt for a room that no longer exists.' }],
    solution: ['down', 'down', 'down', 'down', 'right', 'right', 'right', 'right'],
  },
  {
    id: 'level02',
    numeral: 'II',
    name: 'THE OTHER SIDE',
    subtitle: 'Two plans of the same building, drawn decades apart.',
    intro: 'The echo reality has its own walls.',
    objective: 'Reach the imprint. Your route must exist in both worlds.',
    hint: 'The direct way is not always the remembered way.',
    material: [
      '#############',
      '#...........#',
      '#.....#.....#',
      '#.....#.....#',
      '#.....#.....#',
      '#.....#.....#',
      '#.....#....D#',
      '#...........#',
      '#############',
    ],
    echo: [
      '#############',
      '#.......#...#',
      '#.......#...#',
      '#.......#...#',
      '#.......#...#',
      '#.......#...#',
      '#.......#...#',
      '#...........#',
      '#############',
    ],
    anchor: { x: 1, y: 1 },
    exit: { x: 11, y: 7 },
    plates: [{ id: 'e1', reality: 'echo', x: 11, y: 1 }],
    doors: [{ x: 11, y: 6, requires: ['e1'] }],
    glyphs: [],
    fragments: [{ x: 5, y: 7, text: 'A surveyor’s note: “the east wing was never built twice.”' }],
    solution: ['down', 'down', 'down', 'down', 'down', 'down', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'up', 'up', 'up', 'up', 'up', 'up', 'right', 'right'],
  },
  {
    id: 'level03',
    numeral: 'III',
    name: 'WEIGHT OF MEMORY',
    subtitle: 'Some doors are too heavy for one lifetime.',
    intro: 'Two plates. Two selves. One threshold.',
    objective: 'Hold both plates at once — the echo holds one, you the other.',
    hint: 'The echo stays where your recorded path ends.',
    material: [
      '#############',
      '#.........D.#',
      '#.....#....##',
      '#.....#.....#',
      '#.....#.....#',
      '#.....#.....#',
      '#.....#.....#',
      '#...........#',
      '#############',
    ],
    echo: [
      '#############',
      '#...........#',
      '#.....#.....#',
      '#.....#.....#',
      '#.....#.....#',
      '#.....#.....#',
      '#.....#.....#',
      '#...........#',
      '#############',
    ],
    anchor: { x: 1, y: 1 },
    exit: { x: 11, y: 1 },
    plates: [
      { id: 'e1', reality: 'echo', x: 9, y: 3 },
      { id: 'm1', reality: 'material', x: 1, y: 7 },
    ],
    doors: [{ x: 10, y: 1, requires: ['e1', 'm1'] }],
    glyphs: [],
    fragments: [{ x: 5, y: 7, text: 'A photograph of two people standing in the same place.' }],
    solution: ['down', 'down', 'down', 'down', 'down', 'down', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'up', 'up', 'up', 'up'],
  },
  {
    id: 'level04',
    numeral: 'IV',
    name: 'CONVERGENCE',
    subtitle: 'The archive does not end. It remembers forward.',
    intro: 'Carry the whole path. Both marks. Both selves.',
    objective: 'Trace both glyphs, finish on the imprint, then awaken the brass plate.',
    hint: 'The glyphs are only visible to the echo. Walk through their coordinates.',
    material: [
      '#############',
      '#.........D.#',
      '#.....#....##',
      '#...........#',
      '#..###......#',
      '#...........#',
      '#.....#.....#',
      '#...........#',
      '#############',
    ],
    echo: [
      '#############',
      '#...........#',
      '#.....#.....#',
      '#...........#',
      '#..###......#',
      '#.......#...#',
      '#.....#.....#',
      '#...........#',
      '#############',
    ],
    anchor: { x: 1, y: 1 },
    exit: { x: 11, y: 1 },
    plates: [
      { id: 'e1', reality: 'echo', x: 9, y: 7 },
      { id: 'm1', reality: 'material', x: 5, y: 5 },
    ],
    doors: [{ x: 10, y: 1, requires: ['e1', 'm1'], glyphs: [0, 1] }],
    glyphs: [{ x: 4, y: 3 }, { x: 7, y: 3 }],
    fragments: [{ x: 2, y: 7, text: 'The last page of the archive: a blank floor plan, waiting.' }],
    solution: ['down', 'down', 'right', 'right', 'right', 'right', 'right', 'right', 'down', 'down', 'down', 'down', 'right', 'right'],
  },
];

function parseMap(rows, width, height) {
  const out = [];
  for (let y = 0; y < height; y++) {
    const row = rows[y] || '';
    const line = [];
    for (let x = 0; x < width; x++) line.push(row[x] || '#');
    out.push(line);
  }
  return out;
}

export class Game {
  constructor(levels = LEVELS, events = {}) {
    this.levels = levels;
    this.events = events;
    this.levelIndex = 0;
    this.start(0);
  }

  emit(name, payload) {
    const fn = this.events[name];
    if (fn) fn(payload);
  }

  start(index) {
    this.levelIndex = index;
    const def = this.levels[index];
    this.level = def;
    this.width = def.material[0].length;
    this.height = def.material.length;
    this.materialMap = parseMap(def.material, this.width, this.height);
    this.echoMap = parseMap(def.echo, this.width, this.height);
    this.anchor = { ...def.anchor };
    this.player = { x: def.anchor.x, y: def.anchor.y, facing: 'down' };
    this.exit = { ...def.exit };
    this.route = [];
    this.echo = {
      x: def.anchor.x,
      y: def.anchor.y,
      active: false,
      resting: false,
      replaying: false,
      trail: [],
    };
    this.replay = null;
    this.fracture = null;
    this.plates = def.plates.map((p) => ({ ...p, pressed: false, pulse: 0 }));
    this.doors = def.doors.map((d) => ({
      ...d,
      open: false,
      anim: 0,
      target: 0,
      everOpened: false,
    }));
    this.glyphs = def.glyphs.map((g, i) => ({ ...g, id: `g${i}`, active: false, pulse: 0 }));
    this.fragments = def.fragments.map((f, i) => ({ ...f, id: `f${i}`, collected: false, t: i }));
    this.completed = false;
    this.moves = 0;
    this.elapsed = 0;
    this._previewRoute();
    this.emit('roomStart', { index, level: def });
  }

  reset() {
    this.start(this.levelIndex);
  }

  get inBounds() {
    return (x, y) => x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  doorAt(x, y) {
    return this.doors.find((d) => d.x === x && d.y === y) || null;
  }

  isWalkable(reality, x, y) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return false;
    const map = reality === 'echo' ? this.echoMap : this.materialMap;
    const cell = map[y][x];
    if (cell === '#') return false;
    if (cell === 'D') {
      const door = this.doorAt(x, y);
      return !!door && door.open;
    }
    return true;
  }

  /** Simulate the recorded route in echo reality; returns first blocked step or null. */
  simulateEcho() {
    let x = this.anchor.x;
    let y = this.anchor.y;
    const path = [{ x, y }];
    for (let i = 0; i < this.route.length; i++) {
      const d = DIRECTIONS[this.route[i]];
      const nx = x + d.x;
      const ny = y + d.y;
      if (!this.isWalkable('echo', nx, ny)) return { blockedAt: { x: nx, y: ny, step: i }, path };
      x = nx;
      y = ny;
      path.push({ x, y });
    }
    return { blockedAt: null, path, end: { x, y } };
  }

  _previewRoute() {
    const sim = this.simulateEcho();
    this.preview = sim;
    return sim;
  }

  move(dx, dy) {
    if (this.completed) return false;
    const dirName = Object.keys(DIRECTIONS).find(
      (k) => DIRECTIONS[k].x === dx && DIRECTIONS[k].y === dy
    );
    if (!dirName) return false;
    const nx = this.player.x + dx;
    const ny = this.player.y + dy;
    this.player.facing = dirName;

    if (!this.isWalkable('material', nx, ny)) {
      this.emit('blocked', { x: nx, y: ny, reason: 'architecture' });
      return false;
    }
    // The echo must be able to follow. Reality constrains memory.
    if (!this.isWalkable('echo', nx, ny)) {
      this.emit('blocked', { x: nx, y: ny, reason: 'fracture' });
      return false;
    }
    if (this.route.length >= 64) {
      this.emit('blocked', { x: nx, y: ny, reason: 'limit' });
      return false;
    }

    this.player.x = nx;
    this.player.y = ny;
    this.route.push(dirName);
    this.moves++;
    this.emit('step', { x: nx, y: ny, dir: dirName });
    this._collectFragment(nx, ny);
    this._refreshPlates();
    this._evaluateDoors();

    if (nx === this.exit.x && ny === this.exit.y) {
      this.completed = true;
      this.emit('win', { index: this.levelIndex });
    }
    return true;
  }

  undo() {
    if (this.completed || this.echo.replaying || this.route.length === 0) return false;
    const dirName = this.route.pop();
    const d = DIRECTIONS[dirName];
    this.player.x -= d.x;
    this.player.y -= d.y;
    this.player.facing = dirName === 'up' ? 'down' : dirName === 'down' ? 'up' : dirName === 'left' ? 'right' : 'left';
    this.emit('undo');
    this._refreshPlates();
    this._evaluateDoors();
    return true;
  }

  _collectFragment(x, y) {
    for (const frag of this.fragments) {
      if (!frag.collected && frag.x === x && frag.y === y) {
        frag.collected = true;
        this.emit('fragment', { fragment: frag, x, y });
      }
    }
  }

  _refreshPlates() {
    for (const plate of this.plates) {
      let pressed = false;
      if (plate.reality === 'material') {
        pressed = this.player.x === plate.x && this.player.y === plate.y;
      } else {
        pressed = this.echo.resting && !this.echo.replaying && this.echo.x === plate.x && this.echo.y === plate.y;
      }
      if (pressed && !plate.pressed) {
        plate.pulse = 1;
        this.emit('plate', { plate, on: true });
      }
      plate.pressed = pressed;
    }
  }

  _glyphsForDoor(door) {
    if (!door.glyphs) return true;
    return door.glyphs.every((i) => this.glyphs[i] && this.glyphs[i].active);
  }

  _evaluateDoors() {
    for (const door of this.doors) {
      if (door.open) continue;
      const platesOn = (door.requires || []).every((id) => {
        const p = this.plates.find((pl) => pl.id === id);
        return p && p.pressed;
      });
      if (platesOn && this._glyphsForDoor(door)) {
        door.open = true;
        door.target = 1;
        door.everOpened = true;
        this.emit('door', { door });
      } else {
        door.target = 0;
      }
    }
  }

  shift() {
    if (this.completed || (this.replay && this.echo.replaying)) return false;
    if (this.route.length === 0) {
      this.emit('shiftBlocked', { reason: 'empty' });
      return false;
    }
    const sim = this._previewRoute();
    if (sim.blockedAt) {
      this.fracture = sim.blockedAt;
      this.emit('shiftBlocked', { reason: 'fracture', at: sim.blockedAt });
      return false;
    }

    this.echo.active = true;
    this.echo.resting = false;
    this.echo.replaying = true;
    this.echo.x = this.anchor.x;
    this.echo.y = this.anchor.y;
    this.echo.trail = [{ x: this.anchor.x, y: this.anchor.y }];
    this.replay = { path: sim.path, index: 0, t: 0 };
    this.emit('shift', { path: sim.path });
    this._refreshPlates();
    return true;
  }

  update(dt) {
    this.elapsed += dt;
    for (const plate of this.plates) plate.pulse = Math.max(0, plate.pulse - dt * 2.6);
    for (const g of this.glyphs) g.pulse = Math.max(0, g.pulse - dt * 2.2);
    for (const frag of this.fragments) frag.t += dt;
    for (const door of this.doors) {
      const speed = 2.4;
      if (door.anim < door.target) door.anim = Math.min(door.target, door.anim + dt * speed);
      else if (door.anim > door.target) door.anim = Math.max(door.target, door.anim - dt * speed);
    }

    if (this.replay) {
      const r = this.replay;
      r.t += dt * 1000;
      while (r.t >= ECHO_STEP_MS && r.index < r.path.length - 1) {
        r.t -= ECHO_STEP_MS;
        r.index++;
        const p = r.path[r.index];
        this.echo.x = p.x;
        this.echo.y = p.y;
        this.echo.trail.push(p);
        if (this.echo.trail.length > 80) this.echo.trail.shift();
        this.emit('echoStep', { x: p.x, y: p.y, index: r.index });
        for (const g of this.glyphs) {
          if (g.x === p.x && g.y === p.y && !g.active) {
            g.active = true;
            g.pulse = 1;
            this.emit('glyph', { glyph: g });
          }
        }
      }
      if (r.index >= r.path.length - 1) {
        this.replay = null;
        this.echo.replaying = false;
        this.echo.resting = true;
        this.echo.active = true;
        this._refreshPlates();
        this._evaluateDoors();
        this.emit('echoRest', { x: this.echo.x, y: this.echo.y });
      }
    }
  }

  get state() {
    return {
      levelIndex: this.levelIndex,
      player: this.player,
      echo: this.echo,
      route: this.route,
      doors: this.doors,
      plates: this.plates,
      glyphs: this.glyphs,
      fragments: this.fragments,
      completed: this.completed,
    };
  }
}

/* ── Validation helpers (used by tests / release checks) ── */

export function validateLevels(levels = LEVELS) {
  const report = [];
  for (const def of levels) {
    const errors = [];
    const width = def.material[0].length;
    const height = def.material.length;
    if (def.echo.length !== height) errors.push('echo map height mismatch');
    def.material.forEach((r, i) => { if (r.length !== width) errors.push(`material row ${i} width ${r.length} !== ${width}`); });
    def.echo.forEach((r, i) => { if (r.length !== width) errors.push(`echo row ${i} width ${r.length} !== ${width}`); });
    if (def.exit.x < 1 || def.exit.y < 1 || def.exit.x >= width - 1 || def.exit.y >= height - 1) errors.push('exit out of bounds');

    const doors = def.doors.map((d) => ({ ...d, open: false }));
    const isDoor = (x, y) => doors.find((d) => d.x === x && d.y === y);
    const matWalk = (x, y) => {
      const c = def.material[y]?.[x];
      if (c === undefined || c === '#') return false;
      if (c === 'D') return !!isDoor(x, y)?.open;
      return true;
    };
    const echoWalk = (x, y) => {
      const c = def.echo[y]?.[x];
      if (c === undefined || c === '#') return false;
      if (c === 'D') return !!isDoor(x, y)?.open;
      return true;
    };

    // 1. Recorded route must be walkable in both realities and finish on the imprint.
    let px = def.anchor.x;
    let py = def.anchor.y;
    let ex = def.anchor.x;
    let ey = def.anchor.y;
    const glyphsHit = new Set();
    let step = 0;
    for (const name of def.solution) {
      const d = DIRECTIONS[name];
      if (!d) { errors.push(`bad direction ${name}`); break; }
      if (!matWalk(px + d.x, py + d.y)) { errors.push(`solution blocked in material at step ${step}`); break; }
      if (!echoWalk(ex + d.x, ey + d.y)) { errors.push(`solution blocked in echo at step ${step}`); break; }
      px += d.x; py += d.y; ex += d.x; ey += d.y; step++;
      def.glyphs.forEach((g, i) => { if (g.x === ex && g.y === ey) glyphsHit.add(i); });
    }
    const echoPlate = def.plates.find((p) => p.reality === 'echo');
    if (echoPlate && (ex !== echoPlate.x || ey !== echoPlate.y)) errors.push('solution does not end on echo imprint');

    // 2. Shift latches every door whose echo/glyph requirements are met.
    const latched = new Set(['e1']);
    const openFor = (door, materialPlates) => {
      const req = door.requires || [];
      const echoesOk = req.filter((id) => !id.startsWith('m')).every((id) => latched.has(id));
      const matsOk = req.filter((id) => id.startsWith('m')).every((id) => materialPlates.has(id));
      const glyphsOk = (door.glyphs || []).every((i) => glyphsHit.has(i));
      return echoesOk && matsOk && glyphsOk;
    };
    for (const door of doors) {
      if (openFor(door, new Set())) { door.open = true; latched.add('e1'); }
    }

    // 3. Reach each material plate (opening any doors it enables), then reach the exit.
    const matPlates = def.plates.filter((p) => p.reality === 'material');
    for (const mp of matPlates) {
      const seen = new Set([px + ',' + py]);
      const queue = [[px, py]];
      let found = false;
      while (queue.length) {
        const [cx, cy] = queue.shift();
        if (cx === mp.x && cy === mp.y) { found = true; break; }
        for (const d of Object.values(DIRECTIONS)) {
          const nx = cx + d.x, ny = cy + d.y, key = nx + ',' + ny;
          if (seen.has(key) || !matWalk(nx, ny)) continue;
          seen.add(key); queue.push([nx, ny]);
        }
      }
      if (!found) { errors.push(`material plate ${mp.id} unreachable after shift`); continue; }
      for (const door of doors) if (!door.open && openFor(door, new Set([mp.id]))) door.open = true;
    }

    // 4. Exit must be reachable from the last material plate (or from the echo endpoint).
    const start = matPlates.length ? matPlates[matPlates.length - 1] : { x: px, y: py };
    const seen = new Set([start.x + ',' + start.y]);
    const queue = [[start.x, start.y]];
    let exitReached = false;
    while (queue.length) {
      const [cx, cy] = queue.shift();
      if (cx === def.exit.x && cy === def.exit.y) { exitReached = true; break; }
      for (const d of Object.values(DIRECTIONS)) {
        const nx = cx + d.x, ny = cy + d.y, key = nx + ',' + ny;
        if (seen.has(key) || !matWalk(nx, ny)) continue;
        seen.add(key); queue.push([nx, ny]);
      }
    }
    if (!exitReached) errors.push('exit unreachable after all doors open');
    const allDoorsUsed = doors.every((d) => d.open);
    if (!allDoorsUsed) errors.push('not every door opens during intended solution');

    report.push({ id: def.id, name: def.name, ok: errors.length === 0, errors, steps: def.solution.length });
  }
  return report;
}
