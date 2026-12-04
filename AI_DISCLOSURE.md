# AI DISCLOSURE — SHIFT//ECHO

Game Off 2026 requires entrants to disclose AI-generated content. This is the full account for SHIFT//ECHO.

## What was AI-assisted

Substantially all of the game was produced in an AI-assisted session:

- Game concept development and final scope decision.
- Deterministic state model, level data, movement/echo/plate/door logic.
- Canvas 2D rendering system and visual direction.
- Procedural Web Audio sound design.
- Interface markup, typography system, tutorial and ending copy.
- Automated validation, tests, build script and release documentation.

## Human direction

The project was directed by ONLYGENRE, who set the concept, theme interpretation, art direction, mechanics, room progression, audio rules, quality bar and release requirements. The human owner retains final editorial and release responsibility.

## Tools

- **Verification:** Chromium browser checks; Node.js test runner
- **No generative image, audio, or video models were used.**

## Assets

There are no externally sourced assets in the build. All graphics are drawn procedurally with Canvas 2D; all audio is synthesised at runtime with Web Audio; all text is original. System fonts are referenced by family name and are not redistributed.

## Code

The complete source is human-reviewable in this repository, including deterministic level validation and automated tests. The release build is generated from that source by `scripts/build.mjs`, with a SHA-256 of the game logic recorded in `dist/BUILD_INFO.json`.

## Honesty notes

- No claim is made that the game was play-tested by a large external audience. Verification was performed in Chromium at desktop resolutions.
