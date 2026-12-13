# Query Quest

A bright, guided SQL game for MariaDB exam practice. It's a rebuild of "Incident #404 / The Query Sovereign".

- 34 levels across 6 islands: SELECT basics → filters → JOINs → INSERT/UPDATE/DELETE → subqueries → views, indexes and EXPLAIN
- Your result and the target are shown side by side: correct rows turn green, wrong rows red, and missing rows yellow
- Error messages in plain language ("There is no column called edd. Did you mean edad?")
- Exam-trap detector (NULL with NOT IN, LEFT JOIN filters in WHERE, ONLY_FULL_GROUP_BY, `couta`, the index left-prefix rule)
- 3-step hints, stars, XP, a daily streak, island quizzes, a revision notebook and a free-play sandbox
- English and Spanish. Runs fully in the browser (sql.js) with no API key. Progress is saved in the browser.

## Run it

```
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/
npm run check      # runs every level's solution through the checker
```
