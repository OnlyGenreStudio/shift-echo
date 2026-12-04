import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, LEVELS, DIRECTIONS, validateLevels } from '../src/game.js';

const DT = 1 / 60;
const run = (game, dirs) => {
  for (const d of dirs) {
    const v = DIRECTIONS[d];
    assert.equal(game.move(v.x, v.y), true, `move ${d} from ${game.player.x},${game.player.y} should be legal`);
  }
};
const finishReplay = (game) => {
  let guard = 0;
  while (game.echo.replaying && guard++ < 2000) game.update(DT);
  assert.equal(game.echo.replaying, false, 'echo replay should finish');
};

test('level definitions validate: dimensions, routes, plates, doors, exit', () => {
  const report = validateLevels();
  for (const r of report) {
    assert.equal(r.ok, true, `${r.id}: ${r.errors.join('; ')}`);
  }
});

test('movement is grid-deterministic and walls block', () => {
  const g = new Game(LEVELS);
  const start = { ...g.player };
  assert.equal(g.move(1, 0), true);
  assert.equal(g.move(1, 0), true);
  assert.equal(g.move(1, 0), true);
  assert.equal(g.move(1, 0), false, 'wall at 6,3 blocks movement');
  assert.deepEqual({ x: g.player.x, y: g.player.y }, { x: 5, y: 3 });
  assert.equal(g.route.length, 3);
  g.reset();
  assert.deepEqual({ ...g.player }, start);
});

test('echo replay is deterministic and leaves a resting echo', () => {
  const g = new Game(LEVELS);
  run(g, LEVELS[0].solution);
  const recorded = [...g.route];
  assert.equal(g.shift(), true);
  finishReplay(g);
  const first = { x: g.echo.x, y: g.echo.y, trail: g.echo.trail.map((p) => `${p.x},${p.y}`) };
  assert.equal(g.echo.resting, true);
  assert.deepEqual(g.route, recorded, 'recorded route is immutable during replay');

  g.reset();
  run(g, LEVELS[0].solution);
  assert.equal(g.shift(), true);
  finishReplay(g);
  assert.deepEqual({ x: g.echo.x, y: g.echo.y, trail: g.echo.trail.map((p) => `${p.x},${p.y}`) }, first, 'replay identical');
});

test('reset clears route, echo, glyphs, plates and fragments', () => {
  const g = new Game(LEVELS);
  g.start(3);
  run(g, LEVELS[3].solution);
  assert.equal(g.shift(), true);
  finishReplay(g);
  assert.ok(g.glyphs.every((gl) => gl.active));
  g.reset();
  assert.equal(g.route.length, 0);
  assert.equal(g.echo.active, false);
  assert.equal(g.echo.resting, false);
  assert.ok(g.glyphs.every((gl) => !gl.active));
  assert.ok(g.fragments.every((f) => !f.collected));
  assert.ok(g.doors.every((d) => !d.open));
});

test('empty shift is rejected without mutating state', () => {
  const g = new Game(LEVELS);
  assert.equal(g.shift(), false);
  assert.equal(g.echo.active, false);
  assert.equal(g.route.length, 0);
});

test('every level can be completed by its intended route', () => {
  for (let i = 0; i < LEVELS.length; i++) {
    const def = LEVELS[i];
    const g = new Game(LEVELS);
    g.start(i);
    run(g, def.solution);
    assert.equal(g.shift(), true, `${def.id}: shift should succeed`);
    finishReplay(g);
    assert.ok(g.echo.resting, `${def.id}: echo should rest`);
    for (const door of g.doors) {
      const needsMaterial = (door.requires || []).some((id) => id.startsWith('m'));
      if (!needsMaterial) assert.equal(door.open, true, `${def.id}: echo-only door should open on shift`);
    }

    // Walk from the recording end to the plate (if any), then the exit.
    const target = def.plates.find((p) => p.reality === 'material');
    if (target) {
      // BFS through material with the doors now open, stopping on the plate.
      const path = materialPath(g, g.player, target);
      assert.ok(path, `${def.id}: material plate must be reachable`);
      for (const dir of path) {
        const v = DIRECTIONS[dir];
        g.move(v.x, v.y);
      }
      for (const door of g.doors) {
        const req = door.requires || [];
        const platesOn = req.every((id) => {
          const p = g.plates.find((pl) => pl.id === id);
          return p && (p.reality === 'material'
            ? g.player.x === p.x && g.player.y === p.y
            : g.echo.resting && g.echo.x === p.x && g.echo.y === p.y);
        });
        const glyphsOk = (door.glyphs || []).every((ix) => g.glyphs[ix].active);
        if (platesOn && glyphsOk) g._evaluateDoors();
      }
    }
    const exitPath = materialPath(g, g.player, def.exit);
    assert.ok(exitPath, `${def.id}: exit must be reachable after doors open`);
    for (const dir of exitPath) {
      const v = DIRECTIONS[dir];
      g.move(v.x, v.y);
    }
    assert.equal(g.completed, true, `${def.id}: player should complete the room`);
  }
});

function materialPath(g, from, to) {
  const dirs = Object.entries(DIRECTIONS);
  const key = (x, y) => `${x},${y}`;
  const prev = new Map([[key(from.x, from.y), null]]);
  const queue = [{ x: from.x, y: from.y }];
  while (queue.length) {
    const c = queue.shift();
    if (c.x === to.x && c.y === to.y) {
      const out = [];
      let k = key(c.x, c.y);
      while (prev.get(k)) {
        const { x, y, dir } = prev.get(k);
        out.unshift(dir);
        k = key(x, y);
      }
      return out;
    }
    for (const [dir, v] of dirs) {
      const nx = c.x + v.x, ny = c.y + v.y, nk = key(nx, ny);
      if (prev.has(nk) || !g.isWalkable('material', nx, ny) || !g.isWalkable('echo', nx, ny)) continue;
      prev.set(nk, { x: c.x, y: c.y, dir });
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}
