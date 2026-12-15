# Query Quest mobile app, start-over button, blank-editor difficulty

Date: 2026-12-15

## Intent

Put Query Quest on phones as a real installable Android app (and keep the website
installable from the browser), let players wipe their save and replay everything,
and make Normal/Hard harder on the SQL side by taking away the pre-written query.

## Goals

1. **Android app** — wrap the existing Vite build with Capacitor; produce a debug
   `.apk` that installs and runs on a phone. Same game, same levels, same saves.
2. **Fully offline** — fonts bundled locally (no Google Fonts request); sql.js wasm
   and all art served from the app bundle.
3. **Phone fit** — landscape locked in the app; content clear of notch / gesture bar
   (safe-area insets, `viewport-fit=cover`); Android Back button = in-game back
   (close modal → leave level → go to title → exit app).
4. **Icon + splash** generated from the existing logo/mascot.
5. **Installable website (PWA)** — manifest + service worker so the site can be
   added to the home screen and works offline.
6. **Start over** — a visible Settings button (gear) in the nav opening a small
   settings panel with "Start over". In-game confirm dialog (not `window.confirm`).
   Clears levels, XP, gems, streak, drafts, terminals, stages and difficulty; keeps
   language and sound. Afterwards the player picks a difficulty again. The old
   footer link on the Practice page is removed.
7. **Blank editor by difficulty** — Easy: starter query as today. Normal and Hard:
   editor starts empty, and "Reset code" resets to empty. Saved drafts still restore.
   Levels whose task text/hints depend on the starter (s1 "already written";
   the "fix the starter" subquery level, and any others found by scanning goals and
   hints) get alternative goal/hint text used in blank mode, EN + ES. The Practice
   map (no difficulty chosen) behaves like Normal.

## Non-goals

- iOS build (needs a Mac). Play Store listing/signing (debug apk only for now).
- New levels or changing level solutions/checks.
- Redesigning screens beyond what's needed to fit phones.

## Anti-goals

- Losing existing players' saves when they update.
- App needing internet to play.

## Approaches considered

- **Capacitor wrapper (chosen)** — reuses the web build 1:1, Android SDK + JDK already
  installed here, small native surface (back button, orientation, status bar).
- PWA only — no installable file/store path; rejected as the main route, kept as extra.
- Rewrite in a native/React Native framework — throws away the Phaser stage and editor; rejected.

For difficulty: "blank editor" chosen by the user over "harder task variants".

## Left to the builder

App id (`com.zakariahdouri.queryquest`), splash colors, exact settings-panel layout,
whether autocomplete stays on (it stays on everywhere).
