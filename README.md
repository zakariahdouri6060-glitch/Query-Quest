# Query Quest

A bright, guided SQL game for MariaDB exam practice. Walk Pip the database across six islands, and solve each level by writing real SQL at a terminal.

![Query Quest title screen with Pip, the database mascot](docs/screenshot.webp)

## Features

- 34 levels across 6 islands: SELECT basics → filters → JOINs → INSERT/UPDATE/DELETE → subqueries → views, indexes and EXPLAIN
- Your result and the target are shown side by side: correct rows turn green, wrong rows red, and missing rows yellow
- Error messages in plain language ("There is no column called edd. Did you mean edad?")
- Exam-trap detector (NULL with NOT IN, LEFT JOIN filters in WHERE, ONLY_FULL_GROUP_BY, `couta`, the index left-prefix rule)
- 3-step hints, stars, XP, a daily streak, island quizzes, a revision notebook and a free-play sandbox
- English and Spanish
- Runs fully in the browser (sql.js) with no server and no API key. Progress is saved in the browser.

**Controls:** arrows or WASD to move, Space to jump, E at a terminal to write SQL.

## Built with

TypeScript, React, Phaser, CodeMirror, sql.js and Vite, with Capacitor for the Android app. Tested with Vitest.

## Run it

```
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/
npm run check      # runs every level's solution through the checker
npm test           # unit tests
```

## Phone app

The website is installable: open it on a phone and choose "Add to Home screen". It then runs full screen and works offline.

The Android app wraps the same build with [Capacitor](https://capacitorjs.com). You need Android Studio (for the Android SDK and its bundled Java). Use Android Studio's Java, because newer system Java versions are too new for Gradle:

```
set JAVA_HOME=C:\Program Files\Android\Android Studio\jbr
npm run android:apk     # builds android/app/build/outputs/apk/debug/app-debug.apk
```

Copy `app-debug.apk` to an Android phone and open it to install (allow "install unknown apps" when asked). You can also run `adb install -r android/app/build/outputs/apk/debug/app-debug.apk` with the phone plugged in. `npm run icons` rebuilds the app icon, splash screen and web icons from the Pip artwork.

## Author

Made by Zakaria Hdouri. More of my work: https://zakariahdouri6060-glitch.github.io/

## License

[MIT](LICENSE) © 2026 Zakaria Hdouri
