# SHIFT//ECHO

### *The path you leave behind.*

[![Play SHIFT//ECHO on itch.io](https://img.shields.io/badge/PLAY%20SHIFT%2F%2FECHO-itch.io-b98a4b?style=for-the-badge)](https://onlygenre.itch.io/shift-echo)
[![Game Off 2026 entry](https://img.shields.io/badge/GAME%20OFF%202026-entry-131d2b?style=for-the-badge)](https://itch.io/jam/game-off-2026/rate/5495988)

**Your past is the key to your future.**

A premium 2D spatial puzzle adventure for **Game Off 2026**. You are an explorer inside an abandoned architectural archive where two versions of the same building overlap. Every step you take is remembered. Press `SHIFT` and that memory becomes an **Echo** — a second self that walks your recorded path in the alternate reality, holding pressure plates, passing through walls that only exist there, and opening the way forward.

Play length: **5–10 minutes**, four handcrafted rooms, one complete ending.

**Play in your browser:** https://onlygenre.itch.io/shift-echo  
**Source:** this repository · **Engine:** zero-dependency Canvas 2D + Web Audio

![SHIFT//ECHO title screen](screenshots/01-title.png)

---

## Play

The game is a static HTML5 build. No install, no dependencies, no network requests after load.

```bash
npm start          # http://localhost:4173
```

Or serve the folder with any static server:

```bash
python3 -m http.server 4173
```

> ES modules require HTTP. Opening `index.html` directly from `file://` will not work.

For itch.io, zip the **contents** of `dist/` (not the folder itself), with `index.html` at the archive root.

---

## Controls

| Input | Action |
| --- | --- |
| `WASD` / `Arrow keys` | Move on the grid |
| `Shift` (either) | Release the recorded Echo |
| `R` | Refocus the room (full reset) |
| `Z` / `Backspace` | Retract the last recorded step |
| `H` | Show / hide the live guide |
| `M` | Mute / unmute |
| `Enter` | Start / restart from menus |

Click **SOUND ON/OFF** in the HUD or the `M` key at any time. Audio starts only after your first interaction, as required by browsers.

---

## The rule

A live guide at the bottom of the screen watches what you do and tells you the next single action. It points at the current target in the room, prompts `SHIFT` when you are standing on the imprint, and explains any blocked step. Press `H` to hide it and play unassisted.

Both realities must agree on your path.

- As you walk, a faint Echo walks the same route in the echo plan. Cyan architecture is solid in the echo reality.
- You cannot enter a tile your Echo could not follow. The archive will resist, with a short crack of feedback.
- End your route on the **cyan imprint**, then press `SHIFT`. The Echo replays the full path and stays where it finishes.
- Echoes hold **cyan plates**. You hold **brass plates**. Doors which need both are too heavy for one lifetime.
- In the final room, the Echo must also pass both **glyphs** on its way to the imprint.
- Optional **memory fragments** are hidden off the critical path. They change the final tally, never the solution.

---

## The rooms

1. **FIRST TRACE** — walking, recording, one imprint, one door.
2. **THE OTHER SIDE** — the echo plan has different walls. The direct route has no memory.
3. **WEIGHT OF MEMORY** — hold a brass plate and a cyan plate at the same time, with two selves.
4. **CONVERGENCE** — carry two glyphs, finish on the imprint, awaken the brass plate, open the archive.

Every room has a validated solution. Reset at any time with `R`; no state carries over.

---

## Screenshots

Real captures from the shipped build:

| | |
| --- | --- |
| ![First Trace](screenshots/demo-echo.png) | ![The Other Side](screenshots/demo-other.png) |
| ![Weight of Memory](screenshots/demo-weight.png) | ![Convergence](screenshots/demo-convergence.png) |

---

## Architecture

Zero runtime dependencies. Original procedural art and audio.

```
index.html            menu, HUD, tutorial, completion UI
src/
  main.js             scene flow, input, UI events, runtime loop
  game.js             authoritative deterministic state, levels, validation
  render.js           layered Canvas 2D architectural renderer
  audio.js            procedural Web Audio sound design
  style.css           typographic and interface system
tests/
  engine.test.mjs     movement, replay determinism, reset, solvability
scripts/
  serve.mjs           dependency-free static server
  build.mjs           validation + production build
```

**Contract.** `game.js` owns all state. Rendering and input consume it and never mutate it. Echo replay is a deterministic replay of immutable recorded directions against the echo map. Doors latch only when their plate and glyph conditions are simultaneously true. Reset reconstructs the room from data.

**Rendering.** Two realities are drawn as layered plans: a deep midnight echo plane offset beneath warm limestone architecture, with translucent cyan echo-walls, ink geometry, wall-base occlusion, dust, route traces, and restrained phase effects. All textures are generated from seeded hashes; no image assets are loaded.

**Audio.** Footsteps, phase shifts, echo steps, plate engagement, stone doors, glyph chimes, fragments, and completion chords are synthesised in Web Audio. A filtered brown-noise room tone replaces a music soundtrack.

---

## Verify

```bash
npm test        # 6 tests: contracts, determinism, all four rooms solvable
npm run build   # validates levels, writes dist/, emits BUILD_INFO.json
npm run verify  # both
```

Current status at packaging time:

```
# tests 6
# pass 6
# fail 0
```

`validateLevels()` independently checks map dimensions, intended-route validity in both realities, imprint finish, door conditions, material-plate reachability, exit reachability, and glyph coverage. The build refuses to produce `dist/` if any room fails.

Full playthrough was exercised in Chromium from the title screen through the completion screen, including all four rooms, doors, plates, glyphs, fragments, restart, mute, and replay.

---

## Credits

**ONLYGENRE** — direction, design, code, art direction, sound design.

Built with an AI-assisted production pipeline. Engine: custom Canvas 2D and Web Audio. Typography: system serif and sans faces. Every visible and audible element is generated by the source in this repository.

Licensed under the MIT License. See `CREDITS.md` and `AI_DISCLOSURE.md`.
