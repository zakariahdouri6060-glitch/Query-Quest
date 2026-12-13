# Query Quest 2.5D platformer – design

## Why
Query Quest already teaches SQL for MariaDB exam practice: 34 levels on 6 islands, a query checker, hints and stars. But it's a set of screens, not a game. The user wants a game you actually *play*. Pip runs and jumps through a world with physics, you explore a map of lands, and you choose a difficulty. The look is indie 2D with a sense of depth. Learning SQL stays the main goal, and it should feel fun.

## Goals
- A side-scrolling platformer with physics (run, jump, gravity, enemies, falling into gaps) where Pip is the hero.
- A world map with the 6 existing islands. You walk Pip between them, and they unlock in order.
- **SQL is the way through each level.** Each existing level becomes a locked SQL terminal inside a land. The query you write changes the world.
- A difficulty choice (Easy / Normal / Hard) at the start, which can be changed in settings.
- A 2.5D look: 2D art with parallax background layers that give depth.
- All art comes from Nano Banana (Gemini app), made by the user from `ASSET-PROMPTS.md`.

## Non-goals
- No real 3D (Nano Banana can't make 3D models).
- No multiplayer, accounts or online saves. Progress stays in the browser as it does now.
- No new SQL content in this version: the 34 levels and 6 island quizzes are reused as they are.

## Anti-goals (it fails even if it works if…)
- The platforming gets in the way of learning: a player who is bad at jumping can't get to the SQL. Easy mode must make that impossible.
- The SQL feels tacked on, like a quiz popup with no effect on the world.

## Approaches considered
1. **2.5D platformer** (chosen by the user): 2D side view with parallax layers. All art can come from Nano Banana, and it runs smoothly in the browser.
2. **Real 3D**: true 3D world. Rejected because characters and terrain would need 3D models from somewhere other than Nano Banana, and it would take much longer to build.

## Design
**Flow:** title screen → choose difficulty → world map → walk Pip to an island → play its lands → island boss quiz → next island unlocks.

**Inside a land:** a short side-scrolling stage with platforms, gaps, pickups (data gems, stars, hearts) and enemies. It ends at one or more **SQL terminals**. Walking up to a terminal pauses the action and opens the existing level screen (lesson, editor, side-by-side result). Solving it plays a world effect, and the path ahead opens:
- SELECT levels → hidden "ghost" platforms turn solid
- INSERT → a bridge plank appears
- UPDATE → a bridge raises or a gate lifts
- DELETE → the enemies blocking the way vanish
- subquery / index levels → a gate opens

A wrong query → Pip says "oops" and the existing plain-language error and hint show. You never lose a life for a wrong query.

**Enemies** are "bugs in the data" (Null Ghost, Syntax Bug, Dupe Slime). You beat them by jumping on them. Getting hit costs a heart. With no hearts left, you go back to the last checkpoint and keep your SQL progress.

**Difficulty:**
| | Easy | Normal | Hard |
|---|---|---|---|
| Hearts | 5, slow enemies, no falling damage (you float back up) | 3 | 3, faster enemies |
| SQL hints | all 3 steps, free | 3 steps, each costs gems | only the first step |
| Timer | none | none | per terminal, bonus stars if beaten |
| MariaDB exam-trap checks | warnings only | on | on, and a trap counts as wrong |

**Islands** each get their own parallax background, tiles, props and a boss shown in the quiz. Their colours match the island colours already in the game.

## Calls made by Claude (the user can change any of these)
- **Engine:** Phaser 3 (arcade physics) for the world, inside the existing React + sql.js app. React keeps the SQL editor, lesson, results and menus as an overlay. That way all the existing checking code is reused.
- **Assets:** generated on a flat magenta background, made see-through by a script, and cut into frames automatically by finding each sprite rather than using a fixed grid, because Nano Banana's spacing isn't exact.
- **Placeholders:** the game is built with simple coloured shapes first, so it's playable before all the art exists. Each image replaces its placeholder as it arrives.
- **Controls:** arrows/WASD + Space on keyboard. On-screen buttons on touch screens, because the app is already a PWA and can be installed on phones.
- **Saves:** existing progress (stars, XP, streak) carries over. The difficulty and the furthest land reached are added.

## Left to the builder
- Level layouts for each land (how many lands per island, where the terminals go).
- Exact physics numbers, enemy patterns and how the camera follows Pip.
- Sound effects, using the existing `sound.ts`.
