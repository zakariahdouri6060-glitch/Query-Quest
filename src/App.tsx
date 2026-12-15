import { lazy, Suspense, useEffect, useState } from 'react';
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
import { TitleScreen } from './components/TitleScreen';
import { WorldMap } from './components/WorldMap';
import { SettingsModal } from './components/SettingsModal';
import { useBack } from './backStack';
import { hasBossQuiz, stageIdsOf } from './store';

// Phaser is large: load the game only when a stage opens.
const GameScreen = lazy(() => import('./components/GameScreen').then((m) => ({ default: m.GameScreen })));

type Route =
  | { name: 'title'; choose?: boolean }
  | { name: 'world' }
  | { name: 'stage'; island: number; stage: number }
  | { name: 'map' } | { name: 'level'; index: number } | { name: 'quiz'; island: number } | { name: 'notebook' } | { name: 'sandbox'; initial?: { sql: string; db: 'aulaclic' | 'EMPRESA1' } };

const engine = new SqlEngine(() => wasmUrl);

export default function App() {
  const { p, update, completeLevel, completeQuiz, reset, setDifficulty, addGems, spendGems, markTerminal, clearStage } = useProgress();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [route, setRoute] = useState<Route>({ name: 'title' });
  const [settings, setSettings] = useState(false);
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

  // Phone Back button: one step up the screen tree; on the title screen nothing handles it, so the app exits.
  useBack(() => {
    if (route.name === 'level') go({ name: 'map' });
    else if (route.name === 'stage' || route.name === 'quiz') go({ name: 'world' });
    else go({ name: 'title' });
  }, route.name !== 'title');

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
          <button className="brand" onClick={() => go({ name: 'title' })}>
            <Pip size={38} /> {s.appName}
          </button>
          <div className="nav-links">
            <button className={route.name === 'world' ? 'on' : ''} onClick={() => go(p.difficulty ? { name: 'world' } : { name: 'title', choose: true })}>
              🏝️ {s.play}
            </button>
            <button className={route.name === 'map' ? 'on' : ''} onClick={() => go({ name: 'map' })}>
              🗺️ {s.practice}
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
            <button className="chip difficulty-chip" onClick={() => go({ name: 'title', choose: true })} aria-label={s.difficulty}>
              {p.difficulty ? s.difficultyNames[p.difficulty] : s.difficulty}
            </button>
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
            <button className="icon-btn" aria-label={s.settings} onClick={() => setSettings(true)}>
              ⚙️
            </button>
          </div>
        </nav>
      )}

      {route.name === 'map' && (
        <MapScreen p={p} s={s} lang={p.lang} onLevel={(i) => go({ name: 'level', index: i })} onQuiz={(island) => go({ name: 'quiz', island })} />
      )}
      {route.name === 'title' && (
        <TitleScreen
          key={String(route.choose)}
          s={s}
          difficulty={p.difficulty}
          choose={route.choose}
          onChoose={setDifficulty}
          onPlay={() => go({ name: 'world' })}
          onPractice={() => go({ name: 'map' })}
        />
      )}
      {route.name === 'world' && (
        <WorldMap p={p} s={s} lang={p.lang} onStage={(island, stage) => setRoute({ name: 'stage', island, stage })} onQuiz={(island) => setRoute({ name: 'quiz', island })} />
      )}
      {route.name === 'stage' && (
        <Suspense
          fallback={
            <div className="loading">
              <Pip mood="think" size={110} />
              <p>{s.loadingWorld}</p>
            </div>
          }
        >
        <GameScreen
          island={route.island}
          stageIndex={route.stage}
          engine={engine}
          p={p}
          s={s}
          lang={p.lang}
          actions={{ completeLevel, markTerminal, clearStage, addGems, spendGems, update }}
          onWorld={() => go({ name: 'world' })}
          onNext={() =>
            route.stage + 1 < stageIdsOf(route.island).length
              ? go({ name: 'stage', island: route.island, stage: route.stage + 1 })
              : hasBossQuiz(route.island)
                ? go({ name: 'quiz', island: route.island })
                : go({ name: 'world' })
          }
        />
        </Suspense>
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
        <QuizScreen island={route.island} s={s} lang={p.lang} onDone={(score) => completeQuiz(route.island, score)} onBack={() => go({ name: 'world' })} />
      )}
      {route.name === 'notebook' && <Notebook p={p} s={s} lang={p.lang} onLevel={(i) => go({ name: 'level', index: i })} />}
      {route.name === 'sandbox' && <Sandbox engine={engine} s={s} lang={p.lang} initial={route.initial} />}
      {settings && (
        <SettingsModal
          s={s}
          onClose={() => setSettings(false)}
          onStartOver={() => {
            reset();
            setSettings(false);
            setRoute({ name: 'title', choose: true });
          }}
        />
      )}
    </div>
  );
}
