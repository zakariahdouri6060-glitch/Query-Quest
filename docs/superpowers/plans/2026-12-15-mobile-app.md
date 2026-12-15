# Mobile App, Start Over, Blank Editor — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Query Quest as an offline Android app (debug apk) and installable PWA, add a Settings "Start over", and start the SQL editor empty on Normal/Hard.

**Architecture:** The existing Vite/React/Phaser build in `query-quest/` stays the single codebase. Capacitor wraps `dist/` into `android/`; a tiny back-button stack (`src/backStack.ts`) lets screens and modals claim the Android Back button; `vite-plugin-pwa` adds the web manifest and service worker. Gameplay changes are pure functions in `src/store.ts` and a new `src/game/blankMode.ts`.

**Tech Stack:** React 19, Vite 8, Phaser 4, sql.js, Vitest, Capacitor (core/cli/android/app/status-bar/splash-screen, @capacitor/assets), vite-plugin-pwa, @fontsource fonts.

**Spec:** `docs/superpowers/specs/2026-12-15-mobile-app-design.md`

## Global Constraints

- App id `com.zakariahdouri.queryquest`, app name `Query Quest`, Capacitor `webDir: 'dist'`.
- Landscape locked in the app (`android:screenOrientation="sensorLandscape"` on MainActivity).
- No network requests needed to play (no Google Fonts; wasm, art, fonts in bundle).
- Saved data key `query-quest-progress-v1` unchanged — existing saves must load.
- Start over keeps `lang`, `sound`, `tourDone`; clears everything else incl. `difficulty` (→ `null`).
- Blank editor: `difficulty === 'easy'` → starter as today; `'normal' | 'hard' | null` → empty string.
- All new UI text in both EN and ES (`src/i18n.ts`).
- Gradle builds use Android Studio's JBR: `JAVA_HOME="C:/Program Files/Android/Android Studio/jbr"` (system JDK 26 is too new for Gradle).
- Commits: author email `232425978+zakariahdouri6060-glitch@users.noreply.github.com`, no Co-Authored-By trailer.

## Review Focus

- Existing save without new fields still loads; after Start over the title opens on the difficulty picker.
- Saved draft on Normal/Hard still restores (blank applies only when no draft); "Reset code" on Normal/Hard empties the editor.
- Back button while a modal (settings, difficulty, terminal overlay, tour) is open closes that modal, not the screen.
- Notch/gesture bar never covers the nav, HUD, touch buttons or editor Run button in landscape (812×375).
- First launch offline: game loads, sql.js wasm loads, fonts render (no request to fonts.googleapis.com).

---

### Task 1: Start over in Settings

**Files:**
- Modify: `src/store.ts`, `src/store.test.ts`, `src/App.tsx`, `src/i18n.ts`, `src/styles.css`
- Create: `src/components/SettingsModal.tsx`

**Interfaces:**
- Produces: `resetProgress(p: Progress): Progress` (pure; `useProgress().reset` calls it). `SettingsModal({ s, onClose, onStartOver })`.

- [ ] **Step 1: Failing test** in `src/store.test.ts`: `resetProgress keeps lang/sound/tourDone and clears the rest` — given a progress with `lang:'es', sound:false, tourDone:true, xp:120, gems:9, difficulty:'hard', levels:{s1:3}, drafts:{s1:'x'}, stages:{'0-1':{solved:['s1'],cleared:true}}, streak:{count:4,last:'2026-12-14'}, quizzes:{0:3}`, expect `lang 'es'`, `sound false`, `tourDone true`, `xp 0`, `gems 0`, `difficulty null`, and `levels`, `drafts`, `stages`, `quizzes` all `{}`, `streak {count:0,last:''}`.
- [ ] **Step 2:** `npx vitest run src/store.test.ts` → FAIL (not exported).
- [ ] **Step 3:** Export `resetProgress` from `src/store.ts`; make `reset` use `setP(resetProgress)`.
- [ ] **Step 4:** Test passes.
- [ ] **Step 5:** `SettingsModal`: uses the existing `.modal` styling; shows title `s.settings`, a danger button `s.startOver`; clicking it swaps to a confirm view with `s.startOverBody`, buttons `s.cancel` and `s.startOverConfirm`. Escape/backdrop closes. New i18n keys: `settings` (Settings/Ajustes), `startOver` (Start over/Empezar de nuevo), `startOverBody` (Delete all levels, stars, XP, gems and notes and play everything again from the start? This cannot be undone. / ¿Borrar todos los niveles, estrellas, XP, gemas y apuntes y volver a jugar todo desde el principio? No se puede deshacer.), `startOverConfirm` (Yes, start over/Sí, empezar de nuevo), `cancel` (Cancel/Cancelar). Remove `resetProgress`/`resetConfirm` keys if unused afterwards.
- [ ] **Step 6:** In `App.tsx` add a ⚙️ `icon-btn` (aria-label `s.settings`) after the sound button; on confirm: `reset()`, close modal, `setRoute({ name: 'title', choose: true })`. Remove the Practice-page footer reset link.
- [ ] **Step 7:** `npm test` and `npm run build` pass. Commit `feat: settings panel with start over`.

### Task 2: Blank editor on Normal/Hard

**Files:**
- Create: `src/game/blankMode.ts`, `src/game/blankMode.test.ts`
- Modify: `src/game/levels.ts` (Level type + overrides for `s1`, `m18`), `src/components/LevelScreen.tsx`

**Interfaces:**
- Produces: `isBlank(d: Difficulty | null): boolean`; `starterFor(level: Level, blank: boolean): string`; `goalFor(level: Level, blank: boolean): L`; `hintsFor(level: Level, blank: boolean): [L, L]`. `Level.blank?: { goal?: L; hints?: [L, L] }`.

- [ ] **Step 1: Failing tests** in `blankMode.test.ts`:
  - `isBlank`: easy→false, normal→true, hard→true, null→true.
  - `starterFor(s1, true) === ''`, `starterFor(s1, false) === s1.starter`.
  - `goalFor`/`hintsFor` return `level.blank` overrides when blank, originals otherwise.
  - `every level whose goal or hints mention the starter has blank overrides`: for each level, if `/already written|starter|ya está escrita|código inicial|already correct/i` matches goal.en/goal.es/hints text, then `goalFor(l,true)`/`hintsFor(l,true)` must not match that regex.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement `blankMode.ts`; add `blank` overrides:
  - `s1` goal: "Write a query that shows **every column** of every office (table `oficinas`), then press **Run**." / "Escribe una consulta que muestre **todas las columnas** de todas las oficinas (tabla `oficinas`) y pulsa **Ejecutar**."; hints: "Start with SELECT, then * for all columns." / "Empieza con SELECT y luego * para todas las columnas." and "SELECT * FROM oficinas;".
  - `m18` hints[0]: "First try NOT IN with a subquery on empleados.oficina. Why does nothing disappear? Look for a NULL." / "Prueba primero NOT IN con una subconsulta sobre empleados.oficina. ¿Por qué no desaparece nada? Busca un NULL."; hints[1] unchanged.
- [ ] **Step 4:** Tests pass.
- [ ] **Step 5:** In `LevelScreen.tsx` compute `const blank = isBlank(p.difficulty)`; replace the three `level.starter` uses with `starterFor(level, blank)` and goal/hints rendering with `goalFor`/`hintsFor`.
- [ ] **Step 6:** `npm test`, `npm run check`, `npm run build` pass. Commit `feat: blank editor on normal and hard`.

### Task 3: Back-button stack

**Files:**
- Create: `src/backStack.ts`, `src/backStack.test.ts`
- Modify: `src/App.tsx`, `src/components/SettingsModal.tsx`, `src/components/TitleScreen.tsx`, `src/components/GameScreen.tsx`, `src/components/LevelScreen.tsx`, `src/components/Tour.tsx`

**Interfaces:**
- Produces: `pushBack(handler: () => void): () => void` (returns remover); `handleBack(): boolean` (runs newest handler, true if one ran); `useBack(handler: () => void, active = true): void` (React hook, keeps latest handler via ref).

- [ ] **Step 1: Failing tests**: newest handler runs first; removing a handler falls back to the previous one; `handleBack()` returns false on an empty stack; removing twice is harmless.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Pass.
- [ ] **Step 5:** Wire: App route handler (`level`→map, `stage`/`quiz`→world, `world`/`map`/`notebook`/`sandbox`→title; none on title). Modals register while open: SettingsModal, TitleScreen difficulty modal, GameScreen terminal overlay and pause/clear modals (close/resume), LevelScreen win card and solution-confirm, Tour (skip).
- [ ] **Step 6:** Tests + build pass. Commit `feat: back button stack`.

### Task 4: Offline fonts and phone fit

**Files:** Modify `index.html`, `src/main.tsx`, `src/styles.css`, `package.json`

- [ ] **Step 1:** `npm i @fontsource/fredoka @fontsource/nunito @fontsource/jetbrains-mono`; import weights 500/600/700 (Fredoka), 400/600/700/800 (Nunito), 400/600 (JetBrains Mono) in `main.tsx`; delete the three Google Fonts `<link>`s.
- [ ] **Step 2:** Viewport meta → `width=device-width, initial-scale=1, viewport-fit=cover`; add `<meta name="theme-color" content="#0B0E14">` (use the app's actual background color from styles.css if different).
- [ ] **Step 3:** CSS: pad `.nav`, the game HUD, `TouchPad` and level-screen edges with `env(safe-area-inset-left/right/top/bottom)`; `-webkit-tap-highlight-color: transparent`; `overscroll-behavior: none` on body.
- [ ] **Step 4:** Verify: `npm run build` then `grep -c fonts.googleapis dist/index.html` → `0`. In the browser preview at 812×375 the title, world map, a stage with touch buttons and a level editor all fit with no cut-off controls; screenshot. Commit `feat: offline fonts and safe-area layout`.

### Task 5: Installable website (PWA)

**Files:** Modify `vite.config.ts`, `package.json`; Create `public/pwa-192.png`, `public/pwa-512.png`, `public/pwa-maskable-512.png`, `public/apple-touch-icon.png`, `assets/icon.png` (1024², source for Task 6), `assets/splash.png` (2732², source for Task 6)

- [ ] **Step 1:** Make the icon source: render `public/favicon.svg` (or the Pip mascot) centered on the app background color to `assets/icon.png` 1024² and `assets/splash.png` 2732² with a small script in `scripts/make-icons.ts` (use `sharp`, dev dependency); derive the `public/pwa-*` sizes from it.
- [ ] **Step 2:** `npm i -D vite-plugin-pwa`; `VitePWA({ registerType: 'autoUpdate', manifest: { name: 'Query Quest', short_name: 'Query Quest', display: 'fullscreen', orientation: 'landscape', background_color, theme_color, icons }, workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webp,wasm,woff2,mp3,ogg,json}'], maximumFileSizeToCacheInBytes: 8 * 1024 * 1024 } })`.
- [ ] **Step 3:** Verify: `npm run build` → `dist/sw.js` and `dist/manifest.webmanifest` exist; `npm run preview`, load once, then go offline in devtools (or block network) and reload → game still loads. Commit `feat: installable offline web app`.

### Task 6: Android app with Capacitor

**Files:** Create `capacitor.config.ts`, `android/` (generated), `src/native.ts`; Modify `package.json`, `src/main.tsx`, `android/app/src/main/AndroidManifest.xml`, `.gitignore`, `README.md`

**Interfaces:**
- Consumes: `handleBack()` from Task 3.
- Produces: `initNative(): Promise<void>` — no-op on web; on native: `App.addListener('backButton', () => { if (!handleBack()) App.exitApp(); })`, `StatusBar.hide()`, `SplashScreen.hide()` after first render.

- [ ] **Step 1:** `npm i @capacitor/core @capacitor/app @capacitor/status-bar @capacitor/splash-screen @capacitor/android && npm i -D @capacitor/cli @capacitor/assets`.
- [ ] **Step 2:** `capacitor.config.ts` with appId/appName/webDir from Global Constraints, `android.backgroundColor` = app background, SplashScreen `launchAutoHide: false`.
- [ ] **Step 3:** `npm run build && npx cap add android`; set `android:screenOrientation="sensorLandscape"` on MainActivity; `npx @capacitor/assets generate --android --iconBackgroundColor <bg> --splashBackgroundColor <bg>`.
- [ ] **Step 4:** Implement `src/native.ts`, call `initNative()` from `main.tsx`; vite-plugin-pwa must not register the service worker inside the native app (`if (!Capacitor.isNativePlatform())` around registration, using `injectRegister: null` + manual `registerSW`).
- [ ] **Step 5:** Scripts: `"android:sync": "npm run build && cap sync android"`, `"android:apk": "npm run android:sync && cd android && gradlew.bat assembleDebug"`.
- [ ] **Step 6:** Verify: with JBR `JAVA_HOME`, `npm run android:apk` → `android/app/build/outputs/apk/debug/app-debug.apk` exists. If an emulator image is installed, install with `adb install -r` and launch; screenshot. README gets a "Phone app" section (build + install steps).
- [ ] **Step 7:** Commit `feat: android app with capacitor`.

### Task 7: Final check

- [ ] `npm test`, `npm run check`, `npm run build` green; browser preview at 812×375: Settings → Start over → difficulty picker; Normal level opens with empty editor; Easy level shows starter. Report apk path and size.
