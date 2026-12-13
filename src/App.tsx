import { useEffect, useState } from 'react';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { SqlEngine } from './game/engine';
import { useProgress } from './store';
import { STRINGS } from './i18n';
import { setSoundEnabled, sfx } from './sound';
import { MapScreen } from './components/MapScreen';
import { LevelScreen } from './components/LevelScreen';
import { QuizScreen } from './components/QuizScreen';
import { Notebook } from './components/Notebook';
import { Sandbox } from './components/Sandbox';
import { Pip } from './components/Mascot';
import { GameScreen } from './components/GameScreen';
import { stagesFor } from './world/stages';

type Route =
  | { name: 'stage'; island: number; stage: number }
  | { name: 'map' } | { name: 'level'; index: number } | { name: 'quiz'; island: number } | { name: 'notebook' } | { name: 'sandbox'; initial?: { sql: string; db: 'aulaclic' | 'EMPRESA1' } };

const engine = new SqlEngine(() => wasmUrl);

export default function App() {
  const { p, update, completeLevel, completeQuiz, reset, addGems, spendGems, markTerminal, clearStage } = useProgress();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [route, setRoute] = useState<Route>(() => {
    // TEMPORARY (Task 6 check): ?play=0-1 opens a stage directly. Replaced by the title screen in Task 7.
    const play = new URLSearchParams(location.search).get('play');
    if (play) {
      const [island, n] = play.split('-').map(Number);
      return { name: 'stage', island, stage: n - 1 };
    }
    return { name: 'map' };
  });
  const s = STRINGS[p.lang];

  useEffect(() => {
    engine.load().then(() => setReady(true), () => setFailed(true));
  }, []);
  useEffect(() => {
    setSoundEnabled(p.sound);
  }, [p.sound]);
  useEffect(() => {
    document.documentElement.lang = p.lang;
  }, [p.lang]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  const go = (r: Route) => {
    sfx.click();
    setRoute(r);
  };

  if (!ready)
    return (
      <div className="loading">
        <Pip mood={failed ? 'oops' : 'think'} size={110} />
        <p>{failed ? 'Could not load the SQL engine. Please reload the page.' : 'Filling the tables…'}</p>
      </div>
    );

  const inLevel = route.name === 'level' || route.name === 'quiz' || route.name === 'stage';

  return (
    <div className="app">
      {!inLevel && (
        <nav className="nav">
          <button className="brand" onClick={() => go({ name: 'map' })}>
            <Pip size={38} /> {s.appName}
          </button>
          <div className="nav-links">
            <button className={route.name === 'map' ? 'on' : ''} onClick={() => go({ name: 'map' })}>
              🗺️ {s.map}
            </button>
            <button className={route.name === 'notebook' ? 'on' : ''} onClick={() => go({ name: 'notebook' })}>
              📒 {s.notebook}
            </button>
            <button className={route.name === 'sandbox' ? 'on' : ''} onClick={() => go({ name: 'sandbox' })}>
              🧪 {s.sandbox}
            </button>
          </div>
          <div className="nav-right">
            {p.streak.count > 0 && (
              <span className="chip streak" title={s.streak(p.streak.count)}>
                🔥 <span className="long">{s.streak(p.streak.count)}</span>
                <span className="short">{p.streak.count}</span>
              </span>
            )}
            <span className="chip xp">⭐ {p.xp} {s.xp}</span>
            <div className="seg small" role="radiogroup" aria-label={s.language}>
              {(['en', 'es'] as const).map((l) => (
                <button key={l} role="radio" aria-checked={p.lang === l} className={p.lang === l ? 'on' : ''} onClick={() => update((x) => ({ ...x, lang: l }))}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            <button className="icon-btn" aria-label={s.sound} aria-pressed={p.sound} onClick={() => update((x) => ({ ...x, sound: !x.sound }))}>
              {p.sound ? '🔊' : '🔇'}
            </button>
          </div>
        </nav>
      )}

      {route.name === 'map' && (
        <>
          <MapScreen p={p} s={s} lang={p.lang} onLevel={(i) => go({ name: 'level', index: i })} onQuiz={(island) => go({ name: 'quiz', island })} />
          <footer className="foot">
            <button
              className="link small"
              onClick={() => {
                if (confirm(s.resetConfirm)) reset();
              }}
            >
              {s.resetProgress}
            </button>
          </footer>
        </>
      )}
      {route.name === 'stage' && (
        <GameScreen
          island={route.island}
          stageIndex={route.stage}
          engine={engine}
          p={p}
          s={s}
          lang={p.lang}
          actions={{ completeLevel, markTerminal, clearStage, addGems, spendGems, update }}
          onWorld={() => go({ name: 'map' })}
          onNext={() =>
            route.stage + 1 < stagesFor(route.island).length
              ? go({ name: 'stage', island: route.island, stage: route.stage + 1 })
              : go({ name: 'quiz', island: route.island })
          }
        />
      )}
      {route.name === 'level' && (
        <LevelScreen
          index={route.index}
          engine={engine}
          p={p}
          s={s}
          lang={p.lang}
          onBack={() => go({ name: 'map' })}
          onGo={(i) => go({ name: 'level', index: i })}
          onComplete={completeLevel}
          onDraft={(id, sql) => update((x) => ({ ...x, drafts: { ...x.drafts, [id]: sql } }))}
          onTourDone={() => update((x) => ({ ...x, tourDone: true }))}
          onTryExample={(sql, db) => go({ name: 'sandbox', initial: { sql, db } })}
        />
      )}
      {route.name === 'quiz' && (
        <QuizScreen island={route.island} s={s} lang={p.lang} onDone={(score) => completeQuiz(route.island, score)} onBack={() => go({ name: 'map' })} />
      )}
      {route.name === 'notebook' && <Notebook p={p} s={s} lang={p.lang} onLevel={(i) => go({ name: 'level', index: i })} />}
      {route.name === 'sandbox' && <Sandbox engine={engine} s={s} lang={p.lang} initial={route.initial} />}
    </div>
  );
}
