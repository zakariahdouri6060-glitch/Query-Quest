# Query Quest 2.5D Platformer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Query Quest into a playable side-scrolling platformer. Pip runs and jumps through island stages, and the existing SQL levels become terminals that change the world when solved. A difficulty choice is made at the start.

**Architecture:** Phaser runs the stage (physics, sprites, camera) in a `<canvas>` inside the existing React app. React keeps everything else: title, difficulty, world map, HUD, and the existing `LevelScreen`, reused as a terminal overlay. The two talk only through a small typed event bus. Stage layouts are generated in code from the level list, and pure rule modules (difficulty, effects, stage generator, player rules) carry the unit tests.

**Tech Stack:** React 19, TypeScript, Vite 8, sql.js (existing); Phaser `^4.3.0` (Arcade Physics); Vitest `^5.1.2`; `pngjs` for the asset cleanup script.

**Spec:** `docs/superpowers/specs/2026-12-13-platformer-design.md`

## Global Constraints

- All 34 existing levels and 6 quizzes are reused unchanged. `npm run check` must keep passing.
- The difficulty rules are exactly the values in the spec table:

  | | hearts | enemy speed | fall damage | hint steps | hint cost | timer | traps |
  |---|---|---|---|---|---|---|---|
  | easy | 5 | 0.6× | no | 3 | 0 gems | none | `warn` |
  | normal | 3 | 1× | yes | 3 | 5 gems | none | `on` |
  | hard | 3 | 1.4× | yes | 1 | 0 gems | 180 s | `fatal` |

- A wrong query never costs a heart.
- Losing all hearts sends Pip to the last checkpoint. SQL progress is never lost.
- The existing save key `query-quest-progress-v1` keeps working. New fields get defaults in `initial()`.
- Every UI string is in both English and Spanish (`src/i18n.ts`).
- Art comes only from `public/assets/game/` (cleaned from the user's pack). Ground and backgrounds are drawn in code in the island colours, because the pack's tiles are top-down and it has no background layers.
- Controls: arrows/WASD to move, Space/W/↑ to jump, E/Enter to use a terminal. On-screen buttons appear on touch devices.

## Review Focus

1. **Typing in the SQL editor must not move Pip.** While the terminal overlay is open, Phaser keyboard input is off (Task 6 test: `bus` pause event disables input).
2. **Resizing or rotating a phone mid-stage** keeps the canvas filling its box with no stretched art (Task 5 uses `Scale.FIT` + a parent-resize test in manual verify).
3. **Reloading during a stage** returns the player to the start of that stage, with already-solved terminals still solved (Task 3 test: `buildStage` + solved ids → those blockers already open).
4. **A Hard-mode timer running out** never locks the terminal. It only removes the time bonus (Task 7 test).
5. **Old saves without the new fields** load with `difficulty: null`, so the player is asked to choose (Task 2 test).

---

### Task 0: Repo, test runner, dependencies

**Files:**
- Create: `.gitignore`, `vitest.config.ts`, `src/game/sanity.test.ts`
- Modify: `package.json`

- [ ] **Step 1:** `git init` in `query-quest/`. `.gitignore` gets `node_modules/`, `dist/` and `assets-incoming/`. Commit the current code as `chore: baseline before platformer`.
- [ ] **Step 2:** `npm i phaser@^4.3.0` and `npm i -D vitest@^5.1.2 pngjs @types/pngjs`. Add the script `"test": "vitest run"`. `vitest.config.ts` uses environment `node` and includes `src/**/*.test.ts` and `scripts/**/*.test.ts`.
- [ ] **Step 3:** In `sanity.test.ts`, `expect(LEVELS.length).toBe(34)`. Run `npm test`. Expected: 1 passed.
- [ ] **Step 4:** Commit `chore: add phaser and vitest`.

### Task 1: Clean and install the art pack

The user's zip is extracted in `query-quest/assets-incoming/` (179 PNGs, already transparent). Almost all of them have a pink (magenta) fringe left on their edges.

**Files:**
- Create: `scripts/clean-assets.ts`, `scripts/clean-assets.test.ts`, `src/world/assets.ts`, `src/world/assets.test.ts`
- Output: `public/assets/game/**` (committed)

**Interfaces:**
- Produces: `despill(png: PNG): PNG` (exported from the script). `ASSETS` in `src/world/assets.ts`, shaped as `{ images: Record<ImageKey, string>; anims: Record<AnimKey, { frames: string[]; fps: number; loop: boolean }> }`, with paths relative to `/assets/game/`.
- `AnimKey` = `'pip-idle' | 'pip-run' | 'pip-jump' | 'ghost' | 'bug' | 'slime'`.
- `ImageKey` includes `pip-face-{happy,thinking,amazed,oops}`, `pip-hurt`, `pip-celebrate`, `pip-typing`, `pip-front`, `terminal-locked`, `terminal-unlocked`, `gate-closed`, `gate-open`, `plank`, `ghost-platform`, `gem`, `star`, `heart`, `bulb`, `flag`, `chest-closed`, `chest-open`, `boss-0`…`boss-5`, `hud-{heart,star,gem,bulb,timer,pause,sound-on,sound-off,map,notebook}`, `prop-*` (the 11 prop names without the number prefix), `logo`, `world-map`.

- [ ] **Step 1: Failing test** `despill removes edge magenta, keeps interior colour`. Build a 5×5 PNG: transparent border; ring of `(255,0,255,255)` at the inner edge; centre pixel `(200,160,240,255)` (lilac, like the crab's lens). Assert that the ring pixels end with alpha 0 or `min(r,b) - g <= 40`, and the centre pixel is unchanged. Second test: a coral `(255,107,91)` edge pixel is unchanged.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL (`despill` not defined).
- [ ] **Step 3: Implement `despill`.** Let `m = min(r,b) - g`.
  - Pixels with `m > 120` anywhere become alpha 0.
  - Pixels with `m > 40` within 2 px of a pixel with alpha < 16 get `r -= m`, `b -= m`, and `alpha *= 1 - (m-40)/80`, clamped to 0..255.
  - The script's `main()` reads `assets-incoming/individual/**` and `assets-incoming/animations_uniform/**` (frames come from here), runs `despill`, and writes to `public/assets/game/<group>/<kebab-name>.png`, skipping `tiles/`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Run `npx tsx scripts/clean-assets.ts`. Then rerun the magenta count: each file must have ≤ 3 pixels with `a>40 && r>180 && b>150 && g<110`.
- [ ] **Step 5: Test `every ASSETS path exists on disk`.** It walks `ASSETS.images` and every `anims[*].frames` and checks `fs.existsSync('public/assets/game/' + path)`. Write `src/world/assets.ts` until it passes. Frame rates: run 10 fps loop, idle 6 loop, jump 1 frame per state (Task 5 picks the frame by velocity), enemies 6 loop.
- [ ] **Step 6:** Look at 6 cleaned images on a dark background (bulb, crab, plank, run frame 2, logo, ghost). There should be no visible pink halo. Commit `feat: cleaned art pack and asset manifest`.

### Task 2: Difficulty rules and saved progress

**Files:**
- Create: `src/game/difficulty.ts`, `src/game/difficulty.test.ts`
- Modify: `src/store.ts`, `src/store.test.ts` (new)

**Interfaces:**
- Produces: `type Difficulty = 'easy' | 'normal' | 'hard'`; `type TrapMode = 'warn' | 'on' | 'fatal'`; `interface DifficultyRules { hearts: number; enemySpeed: number; fallDamage: boolean; hintSteps: 1 | 3; hintGemCost: number; timerSec: number | null; trapMode: TrapMode }`; `RULES: Record<Difficulty, DifficultyRules>`.
- `Progress` gains `difficulty: Difficulty | null` (default `null`), `gems: number` (default 0), `stages: Record<string, { solved: string[]; cleared: boolean }>` (default `{}`).
- New store actions: `setDifficulty(d)`, `addGems(n)`, `spendGems(n): boolean` (false and no change if not enough), `markTerminal(stageId, levelId)`, `clearStage(stageId)`.

- [ ] **Step 1: Failing tests.** `RULES` equals the Global Constraints table exactly (one `toEqual` per difficulty). For the store, extract the pure `load(raw: string | null): Progress` and test that `load('{"xp":50}')` gives `difficulty: null, gems: 0, stages: {}, xp: 50`. Test `spendGems` on a pure reducer `spend(p, n)`: with 3 gems, `spend(p,5)` returns `null`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. Keep `useProgress`'s return shape and add the new actions. Pure helpers are exported so they can be tested without React.
- [ ] **Step 4:** Run `npm test` and `npm run check`. Expected: both pass.
- [ ] **Step 5:** Commit `feat: difficulty rules and progress fields`.

### Task 3: Terminal effects and stage generator

**Files:**
- Create: `src/world/effects.ts`, `src/world/stages.ts`, `src/world/physics.ts`, `src/world/stages.test.ts`

**Interfaces:**
- Produces from `physics.ts`: `TILE = 48`, `GRAVITY = 1400`, `JUMP_V = 620`, `RUN_V = 220`, `MAX_GAP_TILES = 3`, `MAX_STEP_TILES = 2`.
- `effects.ts` produces `type Effect = 'reveal' | 'bridge' | 'raise' | 'clear' | 'gate'` and `effectFor(level: Level): Effect`. The first SQL keyword of `level.solution` (skip whitespace and `--` comments) decides it: `SELECT` → reveal, `INSERT`/`REPLACE`/`CREATE TABLE` → bridge, `UPDATE` → raise, `DELETE` → clear, anything else (`CREATE INDEX`, `CREATE OR REPLACE VIEW`, `EXPLAIN`, …) → gate.
- `stages.ts` produces the following (units are tiles; Task 5 multiplies by `TILE`):
  ```ts
  interface StageDef {
    id: string;                 // `${island}-${n}`, n from 1
    island: number;
    width: number;              // tiles
    ground: { x: number; w: number; h: number }[];
    platforms: { x: number; y: number; w: number }[];
    enemies: { kind: 'ghost' | 'bug' | 'slime'; x: number; y: number; range: number }[];
    pickups: { kind: 'gem' | 'heart' | 'star'; x: number; y: number }[];
    checkpoints: number[];      // x positions
    terminals: { levelId: string; x: number; effect: Effect; blocker: Blocker }[];
    exitX: number;
  }
  type Blocker =
    | { type: 'ghost-platforms'; platforms: { x: number; y: number; w: number }[] }
    | { type: 'gap'; x: number; w: number }          // bridge fills it
    | { type: 'ledge'; x: number; h: number }        // raise lifts a platform to it
    | { type: 'enemy-wall'; x: number; count: number }
    | { type: 'gate'; x: number };
  stagesFor(island: number): StageDef[]
  ```
- Lands per island: split that island's levels in order into `Math.ceil(n/3)` lands, as evenly as possible. Islands 0–5 have 4, 7, 5, 7, 6 and 5 levels, so 2, 3, 2, 3, 2 and 2 lands (14 stages).
- Stage layout, using a fixed seed per stage id so it's deterministic: start ground of 8 tiles → for each terminal: a run section of 14–20 tiles with 1–2 gaps (≤ `MAX_GAP_TILES`), 0–2 enemies (kinds chosen by island: ghost on 1 and 4, bug on 0 and 3, slime on 2 and 5) and 3–5 gems → a checkpoint → the terminal → its blocker section of 6–10 tiles that can't be passed until it's solved → after the last terminal, 6 tiles and the exit. Blocker type follows the effect (reveal → ghost-platforms over a 6-tile gap, bridge → gap of 5, raise → ledge of h=4, clear → enemy-wall of 3, gate → gate).

- [ ] **Step 1: Failing tests.**
  - `effectFor` on the real levels: every SELECT-solution level → reveal. The `UPDATE` level → raise. Both `DELETE FROM` → clear. `REPLACE INTO` → bridge. Both `CREATE INDEX` → gate.
  - `every level appears in exactly one terminal, in level order` across all `stagesFor(0..5)`, and the total is 14 stages.
  - `stagesFor(i)` called twice gives deep-equal output (determinism).
  - Reachability: in each stage, outside blocker sections, every gap is ≤ `MAX_GAP_TILES`, every rise between neighbouring ground/platform tops is ≤ `MAX_STEP_TILES`, and no enemy stands inside a gap.
  - Physics sanity: the jump height `JUMP_V²/(2·GRAVITY)` ≥ `MAX_STEP_TILES·TILE + 8`, and the jump distance `RUN_V·2·JUMP_V/GRAVITY` ≥ `MAX_GAP_TILES·TILE + 24`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. Use a small seeded random generator (mulberry32 seeded from a string hash) inside `stages.ts`. No dependency.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: terminal effects and stage generator`.

### Task 4: Player rules (hearts, falls, checkpoints)

**Files:**
- Create: `src/world/playerRules.ts`, `src/world/playerRules.test.ts`

**Interfaces:**
- Produces: `interface RunState { hearts: number; maxHearts: number; checkpointX: number; gems: number; invulnerableUntil: number }`, `startRun(rules: DifficultyRules, startX: number): RunState`, and `type RunEvent = { t: 'hit'; now: number } | { t: 'fall'; now: number } | { t: 'checkpoint'; x: number } | { t: 'pickup'; kind: 'gem' | 'heart' | 'star' }`.
- `step(s: RunState, e: RunEvent, rules: DifficultyRules): { s: RunState; respawn: boolean }`.
  - `hit`: −1 heart unless `now < invulnerableUntil`. Sets `invulnerableUntil = now + 1200`.
  - `fall`: −1 heart if `rules.fallDamage`, else no loss. Always `respawn: true` to the checkpoint.
  - When hearts reach 0: hearts reset to `maxHearts` and `respawn: true`.
  - `heart` pickup: up to `maxHearts`. `gem`: +1.
  - `checkpoint`: only moves forward (keeps the larger x).

- [ ] **Step 1: Failing tests**, one per rule above, using `RULES.easy` and `RULES.normal`. They include "easy fall keeps hearts and respawns", "hit during invulnerability is ignored" and "0 hearts → refill and respawn".
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement as pure functions.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: player run rules`.

### Task 5: Phaser stage scene

**Files:**
- Create: `src/world/bus.ts`, `src/world/bus.test.ts`, `src/world/StageScene.ts`, `src/world/draw.ts`, `src/world/PhaserStage.tsx`

**Interfaces:**
- Consumes: `ASSETS`, `StageDef`/`stagesFor`, `physics.ts`, `RunState`/`step`, `RULES`.
- `bus.ts` produces `createBus()` returning `{ on, off, emit }`, typed by:
  ```ts
  type ToReact =
    | { t: 'terminal'; levelId: string }
    | { t: 'run'; state: RunState }
    | { t: 'exit' };
  type ToGame =
    | { t: 'solved'; levelId: string }   // play the effect, open the blocker
    | { t: 'pause'; paused: boolean };   // also disables keyboard capture
  ```
- `PhaserStage.tsx` produces `<PhaserStage stage={StageDef} rules={DifficultyRules} solved={string[]} bus={Bus} />`. It creates a `Phaser.Game` on mount (Arcade physics, gravity `GRAVITY`, `Scale.FIT`, parent = its div) and destroys it on unmount.
- `draw.ts` produces `drawGround(scene, stage, palette)` and `drawParallax(scene, island)`. Island colours come from `ISLANDS[i].color`. Ground is rounded blocks with a lighter top band. There are 3 parallax layers of soft hill or shape silhouettes per island (sand dunes, small islets, tree crowns, volcano cones, stalactites, snowy peaks) at scroll factors 0.2, 0.45 and 0.7. The island's props from `ASSETS` are scattered on the ground as decoration.

- [ ] **Step 1: Failing test for the bus.** `emit` reaches every `on` handler of that type. `off` removes a handler. Emitting with no handlers doesn't throw.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL. Then implement `bus.ts` and run again. Expected: PASS.
- [ ] **Step 3: Implement `StageScene`.**
  - Pip animations come from `ASSETS.anims`. The jump frame is chosen by vertical speed (rising, falling, landing within 120 ms).
  - Enemies patrol `range` at `RUN_V·0.4·rules.enemySpeed`. Stomping one (Pip falling and above its middle) defeats it. Side contact sends `step(hit)`.
  - Falling below the world sends `step(fall)`.
  - Terminals show "E" when Pip is near. Pressing it emits `terminal` and auto-pauses.
  - On `solved`, the effect plays:
    - reveal: the ghost platforms fade from alpha 0.35 to 1 and become solid.
    - bridge: a plank row slides in.
    - raise: a platform tweens up to the ledge.
    - clear: the enemies pop.
    - gate: the gate image swaps to open and its body is removed.
  - Blockers for levels already in `solved` start open.
  - The camera follows Pip with a deadzone and is bounded to the stage width.
- [ ] **Step 4: Manual verify.** Add a temporary route `?stage=0-1` in `main.tsx` that renders `PhaserStage` alone. Run `npm run dev`. In the browser pane, check:
  - run, jump, and a 3-tile gap can be cleared;
  - stomping an enemy works;
  - getting hit makes Pip blink;
  - falling respawns at the checkpoint;
  - E opens nothing yet, but logs the `terminal` event to the console;
  - resizing the pane keeps the art in proportion.
- [ ] **Step 5:** Remove the temporary route. Run `npm run build`. Expected: no type errors. Commit `feat: phaser stage scene`.

### Task 6: Game screen — HUD, terminal overlay, touch controls

**Files:**
- Create: `src/components/GameScreen.tsx`, `src/components/Hud.tsx`, `src/components/TouchPad.tsx`
- Modify: `src/components/LevelScreen.tsx`, `src/game/judge.ts`, `src/game/judge.test.ts` (new), `src/i18n.ts`, `src/styles.css`

**Interfaces:**
- `judge(engine, level, sql, lang, tableNames, opts?: { trapMode?: TrapMode })`. The default is `'on'`, which keeps today's behaviour.
  - `'warn'`: a `deductHp` trap no longer returns `status: 'trap'`. The verdict continues and keeps `trap` as a warning.
  - `'fatal'`: any trap, including `deductHp: false`, returns `status: 'trap'`.
- `LevelScreen` gains optional props `terminal?: { rules: DifficultyRules; gems: number; onSpendGems: (n: number) => boolean; onSolved: (stars: number) => void; onClose: () => void }`. When `terminal` is set:
  - the back/next navigation is hidden and a "Back to the island" button is shown;
  - hint steps are capped at `rules.hintSteps`;
  - each hint step costs `rules.hintGemCost`, and the button is disabled with the text "Need N gems" when you can't pay;
  - `trapMode` is passed to `judge`;
  - when `timerSec` is set, a countdown shows. Solving before 0 awards +15 XP as a "time bonus". At 0 the countdown just disappears and the terminal stays playable.
  - on a pass, `onSolved(stars)` is called after the win card instead of the next-level button.
- `GameScreen` produces `<GameScreen island={number} stageIndex={number} … />`. It renders `PhaserStage`, `Hud` (hearts, gems, pause, sound) and, on the `terminal` event, `LevelScreen` in terminal mode as a full overlay. It sends `pause` true/false around it. On solve: `markTerminal`, `completeLevel`, and `solved` to the game. On `exit`: `clearStage`, then go to the next stage, or to the island quiz (boss image = `boss-${island}`) after the island's last stage.
- `TouchPad` shows ◀ ▶ Jump Use buttons when `matchMedia('(pointer: coarse)')`. They emit synthetic key states through the bus as `{ t: 'input'; left; right; jump; use }` (add it to `ToGame`).

- [ ] **Step 1: Failing tests** in `judge.test.ts`, using a real `SqlEngine` loaded as `verify-levels.ts` does.
  - A level with a read-only trap (the linter's `READ_ONLY_VIOLATION`) with `trapMode:'warn'` returns a status other than `'trap'` and still has `trap` set.
  - The same SQL with the default returns `'trap'`.
  - A query that triggers a `deductHp:false` warning returns `'trap'` under `'fatal'`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL. Implement the `judge` option and run again. Expected: PASS. `npm run check`: PASS.
- [ ] **Step 3:** Implement terminal mode in `LevelScreen`, then `Hud`, `TouchPad` and `GameScreen`. Strings go in `i18n.ts` in both languages: `backToIsland`, `needGems(n)`, `timeBonus`, `timeLeft`, `paused`.
- [ ] **Step 4: Review Focus test (timer).** Extract the pure function `timerOutcome(elapsedSec: number, timerSec: number | null): { bonus: boolean; locked: false }` and test it: `(200, 180)` → `{ bonus: false, locked: false }`, `(100, 180)` → `{ bonus: true, … }`.
- [ ] **Step 5: Manual verify** in the browser pane on Normal.
  - Solving the first terminal in 0-1 opens its blocker.
  - Typing `wasd` in the editor doesn't move Pip.
  - Hint 1 costs 5 gems.
  - Reloading mid-stage keeps that terminal solved.
  - On a 375×812 mobile viewport, the touch buttons work.
- [ ] **Step 6:** Commit `feat: game screen with terminal overlay`.

### Task 7: Title, difficulty choice, world map, routing, mascot art

**Files:**
- Create: `src/components/TitleScreen.tsx`, `src/components/WorldMap.tsx`
- Modify: `src/App.tsx`, `src/components/Mascot.tsx`, `src/components/QuizScreen.tsx`, `src/i18n.ts`, `src/styles.css`

**Interfaces:**
- `Route` gains `{ name: 'title' }`, `{ name: 'world' }` and `{ name: 'stage'; island: number; stage: number }`. The start route is `title`. The old `map` (level list), `notebook` and `sandbox` stay reachable from the nav as "Practice".
- `TitleScreen`: the logo image, Pip's front image with an idle bob, and Play. If `p.difficulty === null`, Play opens three cards (Easy / Normal / Hard). Each card shows the rules in plain words, generated from `RULES` so they can never drift. The choice is saved with `setDifficulty`. A "Difficulty" button in the nav reopens the cards at any time.
- `WorldMap`: `world-map.png` scaled to fit, with 6 clickable hotspots positioned in % on the image (beach 18/78, filter 50/80, jungle 34/45, volcano 68/58, caves 55/22, summit 84/22).
  - Locked islands are greyed out with a lock. An island unlocks when the previous island's stages are all cleared and its quiz is done.
  - Pip's image walks along a CSS path to the chosen island, then the route goes to its first uncleared stage.
  - Shows stars and stages cleared per island.
- `Pip` in `Mascot.tsx` renders the face images (`pip-face-*`: happy→happy, think→thinking, wow→amazed, oops→oops) as `<img>`. If the image fails to load, it falls back to the existing SVG.
- `QuizScreen` shows `boss-${island}` above the questions.

- [ ] **Step 1: Failing test** for the pure function `islandUnlocked(p: Progress, island: number): boolean` (put it in `store.ts`). Island 0 is always unlocked. Island 1 is locked until both stages `0-1` and `0-2` are `cleared` and `p.quizzes[0] > 0`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL. Implement and run again. Expected: PASS.
- [ ] **Step 3:** Implement the screens and routing.
- [ ] **Step 4: Manual verify (Review Focus 5).** With localStorage holding an old save (`{"xp":50,"levels":{"s1":3}}`), the app opens the title, Play asks for the difficulty, and XP still shows 50.
- [ ] **Step 5:** Commit `feat: title, difficulty choice and world map`.

### Task 8: Full check

- [ ] **Step 1:** `npm test`, `npm run check` and `npm run build`. Expected: all pass with no type errors.
- [ ] **Step 2:** Play from a fresh save in the browser pane on Easy:
  - title → Easy → world map → beach → both stages of island 0, solving each terminal → island quiz with the crab boss → island 1 unlocks.
  - Switch to Hard: hint button shows only one step, timer shows.
  - Switch the language to ES: game strings are translated.
- [ ] **Step 3:** Check the console for errors during the playthrough. Expected: none.
- [ ] **Step 4:** Commit `chore: platformer v1 verified`.
