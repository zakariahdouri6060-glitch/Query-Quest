# Query Quest – Nano Banana asset prompts

Use these in the **Gemini app** with **Nano Banana Pro** (pick "Create images" / the Pro image model).

## How to use this file

1. **Make the Pip reference first** (prompt A1). Keep that chat open.
2. For **every other Pip prompt**, attach the A1 image and stay in the same chat. That keeps Pip looking the same everywhere.
3. **Start every prompt with the Style block below**, then add the prompt for the image.
4. **Save each image with the exact file name shown**, into
   `query-quest/public/assets/raw/` (make the folder if it isn't there). Don't rename or crop anything. I'll do the cutting and cleanup.
5. If an image comes out wrong (wrong colours, extra characters, text where there shouldn't be any), just regenerate it. Keep the best one.
6. Gemini has a daily image limit. Make the images **in the priority order** below (⭐ first), so the game can be built even if you only get partway through.

### Magenta background = "cut me out"
Anything that moves or sits *on top of* the world (Pip, enemies, platforms, props, icons) is made on a **flat magenta #FF00FF background**. I remove that colour to make the image see-through. That's why no part of a character or prop should ever be pink/magenta.

---

## Style block (paste at the top of EVERY prompt)

```
Art style for the game "Query Quest": bright cheerful 2D indie game art, clean bold dark-navy (#1E2A4A) outlines, flat colours with soft cel shading and a gentle highlight, rounded chunky shapes, friendly and cute, readable at small size. Colour palette: teal #1FB5A8, mint #7FE0D6, coral #FF6B5B, sunny yellow #FFC93C, leaf green #58C46B, violet #8E7CF0, sky blue #3A7BD5, navy #1E2A4A. Never use pink or magenta in the artwork itself. No text, no letters, no watermark, no signature unless the prompt asks for text.
```

---

## A. Pip, the hero (⭐ do these first)

**A1 – `pip_reference.png`** · 16:9 ⭐
```
Character turnaround sheet of "Pip", an original game mascot: a chubby teal (#1FB5A8) database cylinder with a lighter mint (#7FE0D6) elliptical top lid and a faint darker band around the middle of the body. Pip wears a small white sailor cap with a coral (#FF6B5B) band and a coral pom-pom on top. Big round navy eyes with white shine dots, rosy coral cheeks, small smile, short stubby arms and short stubby legs with navy little shoes. Show Pip 4 times in one row, same size, evenly spaced, all standing on the same baseline: front view, three-quarter view, side view facing right, back view. Flat magenta #FF00FF background, no shadows, no ground.
```

**A2 – `pip_idle.png`** · 16:9 ⭐ (attach A1)
```
Using the attached character exactly as designed, a sprite strip of Pip's IDLE animation, facing right, side/three-quarter view: 4 frames in one horizontal row, same size, evenly spaced, same baseline, showing a gentle breathing bob (squash slightly down, normal, stretch slightly up, normal). Flat magenta #FF00FF background, no shadows, no ground.
```

**A3 – `pip_run.png`** · 21:9 ⭐ (attach A1)
```
Using the attached character exactly as designed, a sprite strip of Pip's RUN cycle, facing right, side view: 6 frames in one horizontal row, same size, evenly spaced, same baseline, legs and arms swinging, body leaning forward, a small bounce. Flat magenta #FF00FF background, no shadows, no ground.
```

**A4 – `pip_jump.png`** · 16:9 ⭐ (attach A1)
```
Using the attached character exactly as designed, a sprite strip of Pip jumping, facing right, side view: 4 frames in one horizontal row, same size, evenly spaced: 1) crouch before jump, 2) rising with arms up, 3) falling with arms out and surprised face, 4) landing squash. Flat magenta #FF00FF background, no shadows, no ground.
```

**A5 – `pip_hurt_win.png`** · 16:9 (attach A1)
```
Using the attached character exactly as designed, 4 poses of Pip in one horizontal row, same size, evenly spaced, facing right: 1) hurt – knocked back, dizzy swirl eyes, 2) sad "oops" – sweat drop, 3) celebrating – jumping with both arms up and little sparkles, 4) typing on a tiny floating keyboard, focused. Flat magenta #FF00FF background, no shadows, no ground.
```

**A6 – `pip_faces.png`** · 16:9 ⭐ (attach A1)
```
Using the attached character exactly as designed, 4 head-and-shoulders portraits of Pip for a dialogue box, in one horizontal row, same size, evenly spaced, facing the viewer: 1) happy smiling, 2) thinking with one hand on chin and eyes looking up, 3) amazed with mouth open and sparkling eyes, 4) oops – worried with a sweat drop. Flat magenta #FF00FF background, no shadows.
```

---

## B. Enemies ("bugs" in the data)

**B1 – `enemy_null_ghost.png`** · 16:9 ⭐
```
Original game enemy "Null Ghost": a small round see-through pale-violet ghost with an empty hollow circle on its belly (like a zero), sleepy confused eyes, wavy tail. Sprite strip: 4 frames in one horizontal row, same size, evenly spaced, facing left, floating up and down. Flat magenta #FF00FF background, no shadows.
```

**B2 – `enemy_syntax_bug.png`** · 16:9 ⭐
```
Original game enemy "Syntax Bug": a chunky cute beetle with a coral shell shaped like a semicolon pattern, tiny legs, grumpy eyebrows. Sprite strip: 4 frames in one horizontal row, same size, evenly spaced, facing left, walking cycle. Flat magenta #FF00FF background, no shadows.
```

**B3 – `enemy_dupe_slime.png`** · 16:9
```
Original game enemy "Dupe Slime": a small sunny-yellow jelly blob that looks like it's copying itself, with a tiny faded copy peeking out of its side, goofy grin. Sprite strip: 4 frames in one horizontal row, same size, evenly spaced, facing left, hopping squash-and-stretch. Flat magenta #FF00FF background, no shadows.
```

**B4 – `bosses.png`** · 21:9
```
6 original cute-but-big boss characters for a kids' coding game, in one horizontal row, same size, evenly spaced, each facing left: 1) a giant crab made of sand holding a magnifying glass (beach), 2) a big owl with sieve-like wings (filter isles), 3) a vine-covered gorilla holding two linked chain loops (jungle), 4) a lava rock golem with glowing cracks (volcano), 5) a nesting-doll shaped crystal creature with smaller copies inside (caves), 6) a snowy yeti wearing round glasses and holding a book with bookmarks (mountain summit). Flat magenta #FF00FF background, no shadows.
```

---

## C. Things you use in a level

**C1 – `objects_sql.png`** · 16:9 ⭐
```
Game object sprites in one horizontal row, same size, evenly spaced: 1) a chunky retro computer terminal on a stand with a dark screen showing a glowing teal blinking cursor, LOCKED with a small coral padlock, 2) the same terminal UNLOCKED, screen glowing bright green with a checkmark, 3) a tall stone gate with teal glowing runes, closed, 4) the same gate open, 5) a wooden plank bridge section, 6) a translucent ghostly teal floating platform made of glowing grid lines. Flat magenta #FF00FF background, no shadows.
```

**C2 – `objects_pickups.png`** · 16:9 ⭐
```
Small game pickup sprites in one horizontal row, same size, evenly spaced: 1) a shiny teal "data gem" crystal shaped like a tiny cylinder, 2) a gold star, 3) a red heart, 4) a glowing yellow hint light bulb, 5) a checkpoint flag with a teal flag on a pole, 6) a treasure chest, closed, 7) the same chest open with sparkles. Flat magenta #FF00FF background, no shadows.
```

---

## D. The six islands

Each island needs 4 images. Use the island's name and look from the table, and swap it into the four prompts below.

| # | Island | What it looks like |
|---|--------|--------------------|
| 0 | Starter Beach (`beach`) | sunny sand, palm trees, shells, turquoise sea, yellow-and-teal colours |
| 1 | Filter Isles (`filter`) | small grassy islands, giant magnifying glasses and sieves, teal water, mint colours |
| 2 | Join Jungle (`jungle`) | thick green jungle, vines and rope bridges linking trees, leaf-green colours |
| 3 | Change Volcano (`volcano`) | dark rock, glowing coral lava rivers, smoke, coral-and-orange colours |
| 4 | Subquery Caves (`caves`) | deep cave, glowing violet crystals, caves inside caves, violet colours |
| 5 | Index Summit (`summit`) | snowy mountain peak, stone library ruins, giant books, sky-blue colours |

**D1 – `<island>_bg_far.png`** · 21:9 ⭐ (for example `beach_bg_far.png`)
```
Far background layer for a side-scrolling 2D platformer level set on <ISLAND DESCRIPTION>: the sky and the most distant scenery only (distant hills/mountains/horizon), soft and slightly faded colours so it sits far behind the action. Wide panorama, left and right edges must match so it can repeat seamlessly side by side. No characters.
```

**D2 – `<island>_bg_mid.png`** · 21:9 ⭐
```
Middle background layer for a side-scrolling 2D platformer level set on <ISLAND DESCRIPTION>: mid-distance scenery (trees, rocks, buildings or crystals) along the bottom half of the image only, stronger colours than the far layer. Everything above the scenery is flat magenta #FF00FF (no sky). Left and right edges must match so it can repeat seamlessly. No characters.
```

**D3 – `<island>_tiles.png`** · 16:9 ⭐
```
Platform pieces for a side-scrolling 2D platformer level set on <ISLAND DESCRIPTION>, seen straight from the side, in a neat grid with gaps between pieces: top row – a ground block with a grassy/sandy/rocky top edge (left end, middle, right end), middle row – the plain inside-of-the-ground block (left side, middle, right side), bottom row – a small floating platform (left end, middle, right end). Every piece is a perfect square of the same size, the middle pieces tile seamlessly side by side. Flat magenta #FF00FF background in the gaps, no shadows.
```

**D4 – `<island>_props.png`** · 16:9
```
6 decoration props for a side-scrolling 2D platformer level set on <ISLAND DESCRIPTION> (for example plants, rocks, signs, small details that fit this place), in one horizontal row, evenly spaced, side view, standing on the same baseline. Flat magenta #FF00FF background, no shadows.
```

---

## E. Map and menus

**E1 – `world_map.png`** · 16:9 ⭐
```
Top-down illustrated treasure-style world map for a cute 2D adventure game: 6 islands in a turquoise ocean connected by a dotted path, from bottom-left to top-right: a sunny sand beach island, a cluster of small grassy islets, a jungle island, a volcano island with coral lava, an island with a big dark cave entrance and violet crystals, and a tall snowy mountain island at the end. Soft clouds, little boats and waves. No text, no labels.
```

**E2 – `title_screen.png`** · 16:9 ⭐ (attach A1)
```
Title screen illustration for a cute 2D platformer: the attached character Pip standing heroically on a grassy cliff at the left, looking out over a bright ocean with the six islands of the adventure in the distance (beach, small islets, jungle, volcano, crystal cave, snowy summit), sunrise sky. Leave the top centre of the image as clear open sky for the game title. No text.
```

**E3 – `logo.png`** · 16:9
```
Game logo that reads exactly "QUERY QUEST" in big chunky rounded bubbly letters, teal (#1FB5A8) fill with a thick navy outline and a white highlight, a small coral sailor-cap pom-pom dotting the letter Q, slight playful bounce in the letters. Flat magenta #FF00FF background. Only those two words, spelled exactly Q-U-E-R-Y Q-U-E-S-T.
```

**E4 – `difficulty_badges.png`** · 16:9 ⭐
```
3 round game badges for choosing difficulty, in one horizontal row, same size, evenly spaced, no text: 1) EASY – a green badge with a smiling sun, 2) NORMAL – a yellow badge with a sword and shield, 3) HARD – a coral-red badge with a flaming skull-shaped database cylinder (cute, not scary). Flat magenta #FF00FF background, no shadows.
```

**E5 – `hud_icons.png`** · 16:9
```
Small game interface icons in one horizontal row, same size, evenly spaced, simple bold shapes readable at 32 pixels: heart, gold star, teal data gem, hint light bulb, stopwatch, pause button, speaker (sound on), speaker crossed out (sound off), map, notebook. Flat magenta #FF00FF background, no shadows.
```

---

## Priority order (if you run out of images for the day)

1. A1, A2, A3, A4, A6
2. B1, B2, C1, C2
3. Starter Beach D1–D3, E1, E2, E4
4. The other 5 islands D1–D3
5. Everything else (A5, B3, B4, all D4, E3, E5)

That's 41 images in total. The ⭐ ones (about 30) are enough for a first playable version.
