# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Vanilla JavaScript Tetris implementation using HTML5 Canvas. Three files, no dependencies, no build step, no `package.json`.

- `index.html` — DOM structure: `#board` canvas (300×600, the 10×20 grid), `#next-canvas` (120×120, next-piece preview), `#hold-canvas` (hold slot), `#queue-0..3` (extended-preview mini canvases), HUD spans (`#score`, `#lines`, `#level`), `#energy-fill` (ability bar), `#mode-select` (challenge picker), `#objective-text`, `#toast`, and the `#overlay` / `#ability-overlay` modals.
- `style.css` — dark/retro arcade visual theme (flexbox layout, backdrop-blur overlays).
- `game.js` — all game logic (single file, no modules).

## Running / testing

There is no build, lint, or test tooling in this repo. To run the game, serve the directory statically and open it in a browser:

```bash
npx serve .
# or
python3 -m http.server 8000
```

Or open `index.html` directly in a browser (`start index.html` on Windows). Verify changes manually by playing the game — there are no automated tests.

## Architecture (`game.js`)

Everything lives in one file with module-level `let` state (`board`, `current`, `queue`, `hold`, `score`, `lines`, `level`, `energy`, `challenge`, etc.) — no classes, no build-time modules.

- **Board model**: `ROWS × COLS` matrix; each cell is `0` (empty) or a color index identifying which piece locked there. Indices `1–7` are the standard tetrominoes, `8` is Nut, `9–11` are the pentominoes (Plus/U/Y), `12` is the Single reward block, `13–17` are power-piece types (never persisted — see below), `18` is garbage.
- **Pieces**: `PIECES` array of matrices (index 0 unused so piece type == color index). Rotation is a transpose+reverse (`rotateCW`/`rotateCCW`), not stored per-orientation. `randomPiece()` draws 80% from `STANDARD_TYPES` (I/O/T/S/Z/J/L) and 20% from `EXTRA_TYPES` (Nut, Plus, U, Y).
- **Piece queue**: `queue` (array, `QUEUE_SIZE = 6`) replaces a single "next" piece; `queue[0]` is what `#next-canvas` shows. `spawn()` shifts `queue[0]` into `current` and refills via `nextQueueItem()`, which forces a power piece or the Single reward piece when `pendingPowerUp`/`pendingSingleReward` is set (see Power-ups below), otherwise calls `randomPiece()`.
- **Collision** (`collide`): checks a shape against board bounds and locked cells at a given offset. This is the single shared predicate — used for movement, rotation, ghost-piece projection, and spawn-blocking (game-over check). Reuse it rather than writing new bounds checks.
- **Wall kicks** (`tryRotate`): after rotating, tries offsets `[0, -1, 1, -2, 2]` and takes the first that doesn't collide. Rotation direction flips to CCW when the active challenge's `reverseAtLevel` is met.
- **Lock sequence**: `lockPiece()` snapshots undo state, detects T-spins, then either `applyPowerEffect()` (power pieces — see below) or `merge()` + `clearLines()` + `spawn()`.
- **Power-ups** (`BOMB`/`LIGHTNING`/`DYE`/`GRAVITY`/`FREEZE`, types 13–17): 1×1 pieces spawned via `pendingPowerUp` (set every `POWERUP_LINE_INTERVAL` lines cleared). They never merge into the board — `applyPowerEffect()` runs `destroyArea3x3`, `clearRowAndColumn`, `dyeClear`, `compactGravity`, or sets `freezeUntil` instead.
- **Combo/scoring extras**: `clearLines(isTSpin)` tracks `comboCount` (resets on a no-clear lock), `backToBackTetris` (1.5× bonus on consecutive 4-line clears), a perfect-clear bonus, and feeds `energy` (+10/line, ability charge). T-spins are detected in `detectTSpin()` via a 3-corner check around the T piece's center.
- **Hold** (`holdPiece()`, keys `C`/`Shift`): swaps `current` with `hold`, storing the piece's *base* (unrotated) shape; gated by `canHold`, which resets to `true` only in `spawn()` (one hold per piece).
- **Abilities**: `energy` fills to 100 from line clears; `KeyE` opens `#ability-overlay` (`openAbilityMenu()`), pausing the drop loop until a choice (`Digit1`-`4` or click) resolves in `useAbility()` — extended preview, piece swap, 10s slow-mo (`slowMoUntil`), or one-shot undo via `captureSnapshot()`/`useUndo()` (snapshotted before every lock).
- **Challenges** (`CHALLENGES` config, picked via `#mode-select`): `marathon` is the classic endless mode; others set `lineTarget`/`timeLimit`/`surviveTime`/`garbageInterval`/`preset`/`invisible`/`reverseAtLevel`, checked each frame in `handleChallengeTick()` and after each clear in `checkChallengeProgress()`, ending in `winChallenge()`/`failChallenge()`.
- **Game loop** (`loop`, driven by `requestAnimationFrame`): accumulates elapsed time in `dropAccum`; when it exceeds the effective drop interval (doubled during slow-mo, skipped during `freezeUntil`), drops the piece one row or locks it. Also runs `handleChallengeTick()` and calls `draw()` every frame. Skipped while `abilityMenuOpen`.
- **Ghost piece** (`ghostY`): projects `current` straight down via repeated `collide` checks; drawn at `globalAlpha = 0.2`.
- **Scoring**: `LINE_SCORES = [0, 100, 300, 500, 800]` × `level` on line clear, plus T-spin/combo/B2B/perfect-clear/power-effect/reward-piece bonuses (see above). Hard drop adds 2 pts/row dropped, soft drop adds 1 pt/row. Level = `floor(lines / 10) + 1`; `dropInterval = max(100, 1000 - (level - 1) * 90)`.
- **Sound/toast**: `playSound(kind)` generates short beeps procedurally via `AudioContext` (no audio assets); `showToast(text)` flashes a message in `#toast` for combos/T-spins/power-ups/etc.
- **Input**: single `keydown` listener switches on `e.code` (arrows, `Space`, `KeyX`/`ArrowUp` rotate, `KeyC`/`Shift` hold, `KeyE` ability, `KeyP` pause). When `abilityMenuOpen`, keys are redirected to the ability picker instead. Input is otherwise ignored while `paused` or `gameOver`.
- **Cross-file constraint**: if `COLS`, `ROWS`, or `BLOCK` change, the `#board` canvas `width`/`height` in `index.html` must be updated to match (`COLS × BLOCK`, `ROWS × BLOCK`).
