import { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { DB_TABLES, type SqlEngine, type Table, type TableInfo } from '../game/engine';
import { ISLANDS, LEVELS, type Lang } from '../game/levels';
import { goalFor, hintsFor, isBlank, starterFor } from '../game/blankMode';
import { useBack } from '../backStack';
import { judge, reference, type Verdict } from '../game/judge';
import type { Progress } from '../store';
import type { Strings } from '../i18n';
import { sfx } from '../sound';
import { Pip, type Mood } from './Mascot';
import { Rich, Stars } from './Rich';
import { SqlEditor, type SqlEditorHandle } from './SqlEditor';
import { DataTable, PlanView } from './Results';
import { Tour } from './Tour';
import { TIME_BONUS_XP, timerOutcome, type DifficultyRules } from '../game/difficulty';
import type { TerminalVisit } from '../game/terminalMemory';

interface Props {
  index: number;
  engine: SqlEngine;
  p: Progress;
  s: Strings;
  lang: Lang;
  onBack: () => void;
  onGo: (index: number) => void;
  onComplete: (id: string, stars: number) => number;
  onDraft: (id: string, sql: string) => void;
  onTourDone: () => void;
  onTryExample: (sql: string, db: 'aulaclic' | 'EMPRESA1') => void;
  /** Set when the level is opened from a terminal inside a stage. */
  terminal?: TerminalMode;
}

export interface TerminalMode {
  rules: DifficultyRules;
  gems: number;
  onSpendGems: (n: number) => boolean;
  /** Hints already bought and when this terminal was first opened, kept across reopenings. */
  visit?: TerminalVisit;
  onHints?: (hints: number) => void;
  /** Called from the win card; `bonus` is true when the Hard timer was beaten. */
  onSolved: (stars: number, bonus: boolean) => void;
  onClose: () => void;
}

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

export function LevelScreen({ index, engine, p, s, lang, onBack, onGo, onComplete, onDraft, onTourDone, onTryExample, terminal }: Props) {
  const level = LEVELS[index];
  const blank = isBlank(p.difficulty);
  const island = ISLANDS[level.island];
  const islandLevels = LEVELS.filter((l) => l.island === level.island);
  const [sql, setSql] = useState(p.drafts[level.id] ?? starterFor(level, blank));
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [hints, setHints] = useState(terminal?.visit?.hints ?? 0);
  const [confirmSolution, setConfirmSolution] = useState(false);
  const [tab, setTab] = useState<'learn' | 'tables' | 'hints'>('learn');
  const [view, setView] = useState<'mine' | 'target'>('target');
  const [win, setWin] = useState<{ stars: number; xp: number } | null>(null);
  const [mascot, setMascot] = useState<{ mood: Mood; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const editor = useRef<SqlEditorHandle>(null);
  const [showTour, setShowTour] = useState(!p.tourDone && index === 0);
  const rules = terminal?.rules;
  const hintSteps = rules?.hintSteps ?? 3;
  const hintCost = rules?.hintGemCost ?? 0;
  const [startedAt, setStartedAt] = useState(() => terminal?.visit?.startedAt ?? Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [bonus, setBonus] = useState(false);
  useEffect(() => {
    if (!rules?.timerSec || win) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [rules?.timerSec, win]);
  // Back on the win card: in a terminal it counts as continuing (so the solve is kept), in practice it just closes the card.
  useBack(() => (win && terminal ? terminal.onSolved(win.stars, bonus) : setWin(null)), !!win);
  const secondsLeft = rules?.timerSec ? Math.max(0, Math.ceil(rules.timerSec - (now - startedAt) / 1000)) : null;

  // reset per level
  useEffect(() => {
    setSql(p.drafts[level.id] ?? starterFor(level, blank));
    setVerdict(null);
    setHints(terminal?.visit?.hints ?? 0);
    setConfirmSolution(false);
    setTab('learn');
    setView('target');
    setWin(null);
    setMascot(null);
    setStartedAt(terminal?.visit?.startedAt ?? Date.now());
    setBonus(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level.id]);

  const ref = useMemo(() => reference(engine, level), [engine, level]);

  const tables: TableInfo[] = useMemo(() => {
    const db = engine.fresh(level.setup);
    try {
      const others = DB_TABLES[level.db].filter((t) => !level.tables.includes(t));
      return engine.describe(db, [...level.tables, ...others]);
    } finally {
      db.close();
    }
  }, [engine, level]);

  // For index levels: the slow plan before the student changes anything.
  const startPlan = useMemo(() => {
    if (level.check.type !== 'plan') return [];
    const db = engine.fresh(level.setup);
    try {
      return engine.planFor(db, level.check.query);
    } finally {
      db.close();
    }
  }, [engine, level]);

  const schema = useMemo(() => Object.fromEntries(tables.map((t) => [t.name, t.columns.map((c) => c.name)])), [tables]);

  const run = () => {
    if (busy || !sql.trim()) return;
    setBusy(true);
    sfx.run();
    const v = judge(engine, level, sql, lang, level.tables, { trapMode: rules?.trapMode });
    setVerdict(v);
    setBusy(false);
    if (v.status === 'pass') {
      setView('mine');
      const stars = hints >= 3 ? 1 : hints > 0 ? 2 : 3;
      const t = timerOutcome((Date.now() - startedAt) / 1000, rules?.timerSec ?? null);
      setBonus(t.bonus);
      const xp = onComplete(level.id, stars) + (t.bonus ? TIME_BONUS_XP : 0);
      setMascot({ mood: 'wow', text: pick(s.mascotPass) });
      sfx.pass();
      setTimeout(() => {
        setWin({ stars, xp });
        stars && Array.from({ length: stars }, (_, i) => setTimeout(() => sfx.star(i), 350 + i * 220));
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
          confetti({ particleCount: 90, spread: 75, origin: { y: 0.35 }, colors: ['#1FB5A8', '#FFC93C', '#FF6B5B', '#58C46B', '#8E7CF0'] });
      }, 450);
    } else if (v.status === 'error') {
      setMascot({ mood: 'oops', text: pick(s.mascotError) });
      sfx.fail();
    } else if (v.status === 'fail' || v.status === 'trap') {
      setView('mine');
      setMascot({ mood: 'think', text: pick(s.mascotFail) });
      sfx.fail();
    } else {
      setView('mine');
      setMascot({ mood: 'happy', text: '' });
    }
  };

  const changeSql = (v: string) => {
    setSql(v);
    onDraft(level.id, v);
  };

  /** Hints may cost gems in a stage; returns false (and does nothing) when the player can't pay. */
  const pay = () => !terminal || hintCost === 0 || terminal.onSpendGems(hintCost);
  const canPay = !terminal || hintCost === 0 || terminal.gems >= hintCost;
  const revealHint = () => {
    if (!pay()) return;
    sfx.click();
    const next = Math.min(2, hints + 1);
    setHints(next);
    terminal?.onHints?.(next);
  };
  const revealSolution = () => {
    if (!pay()) return;
    sfx.click();
    setHints(3);
    terminal?.onHints?.(3);
    setConfirmSolution(false);
  };
  const costLabel = terminal && hintCost > 0 ? (canPay ? ` · ${s.hintCost(hintCost)}` : '') : '';

  const isState = level.check.type === 'state';
  const isPlan = level.check.type === 'plan' || level.check.type === 'explain';
  const done = p.levels[level.id] ?? 0;
  const next = index + 1 < LEVELS.length ? index + 1 : null;

  return (
    <div className="level-screen" style={{ ['--island' as string]: island.color }}>
      <header className="level-top">
        <button className="btn ghost" onClick={terminal ? terminal.onClose : onBack}>
          ← {terminal ? s.backToIsland : s.map}
        </button>
        <div className="level-crumb">
          <span className="island-chip">
            {island.emoji} {island.name[lang]}
          </span>
          {!terminal && <div className="level-dots" aria-label={s.progressLabel(islandLevels.filter((l) => p.levels[l.id]).length, islandLevels.length)}>
            {islandLevels.map((l) => {
              const i = LEVELS.indexOf(l);
              const unlocked = i === 0 || (p.levels[LEVELS[i - 1].id] ?? 0) > 0;
              return (
                <button
                  key={l.id}
                  className={`dot ${l.id === level.id ? 'current' : ''} ${p.levels[l.id] ? 'done' : ''}`}
                  disabled={!unlocked}
                  onClick={() => onGo(i)}
                  title={l.title[lang]}
                />
              );
            })}
          </div>}
        </div>
        {secondsLeft !== null && (
          <div className={`chip timer ${secondsLeft === 0 ? 'out' : ''}`} role="timer" aria-label={s.timeLeft}>
            ⏱ {secondsLeft > 0 ? `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}` : s.timeUp}
          </div>
        )}
        {terminal && <div className="chip gems">💎 {terminal.gems}</div>}
        <div className="top-xp">
          ⭐ {p.xp} {s.xp}
        </div>
      </header>

      <div className="level-grid">
        {/* ── Left: mission + help ── */}
        <aside className="side">
          <section className="card mission" data-tour="goal">
            <div className="mission-head">
              <Pip mood={mascot?.mood ?? 'happy'} size={68} />
              <div>
                <div className="concept-chip">{level.concept[lang]}</div>
                <h1 className="level-title">
                  <span className="level-num">{index + 1}</span> {level.title[lang]}
                </h1>
                {done > 0 && <Stars n={done} size={16} />}
              </div>
            </div>
            <p className="goal-text">
              <Rich text={goalFor(level, blank)[lang]} />
            </p>
            {mascot?.text && <div className="pip-says">{mascot.text}</div>}
          </section>

          <section className="card help" data-tour="tabs">
            <div className="tabs" role="tablist">
              {(['learn', 'tables', 'hints'] as const).map((k) => (
                <button key={k} role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>
                  {k === 'learn' ? '📘 ' + s.tabLearn : k === 'tables' ? '🗂️ ' + s.tabTables : `💡 ${s.tabHints}`}
                  {k === 'hints' && hints > 0 && <span className="badge">{Math.min(hints, 3)}</span>}
                </button>
              ))}
            </div>

            {tab === 'learn' && (
              <div className="tab-body">
                <p>
                  <Rich text={level.lesson.text[lang]} />
                </p>
                <div className="example">
                  <div className="example-label">{s.example}</div>
                  <pre>{level.lesson.example}</pre>
                  {!terminal && (
                    <button className="link" onClick={() => onTryExample(level.lesson.example, level.db)}>
                      {s.tryExample}
                    </button>
                  )}
                </div>
                {level.lesson.tip && (
                  <div className="tip">
                    <strong>{s.tip}:</strong> <Rich text={level.lesson.tip[lang]} />
                  </div>
                )}
                {isState && <div className="tip soft">🔄 {s.freshTables}</div>}
              </div>
            )}

            {tab === 'tables' && (
              <div className="tab-body">
                <p className="muted small">
                  {s.clickToInsert} <span className="db-chip">{level.db}</span>
                </p>
                {tables.map((t) => (
                  <TableCard key={t.name} t={t} focus={level.tables.includes(t.name)} engine={engine} setup={level.setup} s={s} onInsert={(x) => editor.current?.insert(x)} />
                ))}
              </div>
            )}

            {tab === 'hints' && (
              <div className="tab-body">
                <p className="muted small">{s.starsRule}</p>
                <ol className="hint-list">
                  {hintsFor(level, blank).map((h, i) =>
                    i < hints ? (
                      <li key={i} className="hint open">
                        <Rich text={h[lang]} />
                      </li>
                    ) : null
                  )}
                </ol>
                {hints < Math.min(2, hintSteps) && (
                  <button className="btn soft" onClick={revealHint} disabled={!canPay}>
                    💡 {canPay ? `${s.showHint} ${hints + 1}${costLabel}` : s.needGems(hintCost)}
                  </button>
                )}
                {hintSteps >= 3 && hints === 2 && !confirmSolution && (
                  <button className="btn soft" onClick={() => setConfirmSolution(true)} disabled={!canPay}>
                    🔑 {canPay ? `${s.showSolution}${costLabel}` : s.needGems(hintCost)}
                  </button>
                )}
                {confirmSolution && (
                  <div className="confirm">
                    <p>{s.solutionWarn}</p>
                    <button className="btn coral" onClick={revealSolution}>
                      {s.showSolution}
                    </button>
                  </div>
                )}
                {hints >= 3 && (
                  <div className="solution">
                    <pre>{level.solution}</pre>
                    <button className="btn soft" onClick={() => changeSql(level.solution.replace(/ (FROM|WHERE|GROUP BY|HAVING|ORDER BY|INNER JOIN|LEFT JOIN|SET|VALUES|ON pedidos|ON SUSCRIPCION) /g, '\n$1 '))}>
                      {s.useSolution}
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        </aside>

        {/* ── Right: editor + results ── */}
        <main className="work">
          <section className="card editor-card" data-tour="editor">
            <div className="editor-head">
              <span className="editor-label">{s.yourQuery}</span>
              <span className="muted small kbd-hint">{s.ctrlEnter}</span>
            </div>
            <SqlEditor ref={editor} value={sql} onChange={changeSql} onRun={run} schema={schema} placeholder={s.writeQueryHere} />
            <div className="editor-actions">
              <button className="btn run" onClick={run} disabled={busy} data-tour="run">
                ▶ {busy ? s.running : s.run}
              </button>
              <button
                className="btn ghost"
                onClick={() => {
                  sfx.click();
                  changeSql(starterFor(level, blank));
                  setVerdict(null);
                  setView('target');
                }}
              >
                ↺ {s.resetCode}
              </button>
            </div>
          </section>

          <section className="card results" data-tour="target">
            {verdict && <VerdictBanner v={verdict} s={s} />}

            {isPlan ? (
              <div className="plan-compare">
                {verdict?.plan && verdict.plan.length > 0 ? (
                  <div>
                    <h3 className="pane-title">{s.planYours}</h3>
                    <PlanView steps={verdict.plan} s={s} />
                  </div>
                ) : (
                  !verdict &&
                  startPlan.length > 0 && (
                    <div>
                      <h3 className="pane-title">{s.planNow}</h3>
                      <PlanView steps={startPlan} s={s} />
                    </div>
                  )
                )}
                <div>
                  <h3 className="pane-title">
                    {s.planGoal}: {s.planTitle}
                  </h3>
                  <PlanView steps={ref.targetPlan ?? []} s={s} />
                </div>
              </div>
            ) : (
              <ResultPanes verdict={verdict} target={ref.target!} view={view} setView={setView} s={s} title={isState ? s.targetStateTitle : s.targetTitle} />
            )}
          </section>
        </main>
      </div>

      {win && (
        <div className="modal-back" role="dialog" aria-modal="true">
          <div className="modal win">
            <Pip mood="wow" size={96} />
            <h2>{s.pass}</h2>
            <div className="win-stars">
              <Stars n={win.stars} size={44} />
            </div>
            {win.xp > 0 && <div className="xp-pop">{s.xpGained(win.xp)}</div>}
            {bonus && <div className="xp-pop bonus">⏱ {s.timeBonus(TIME_BONUS_XP)}</div>}
            <div className="learned">
              <div className="learned-label">{s.learned}</div>
              <Rich text={level.win[lang]} />
            </div>
            {verdict?.reason?.code === 'ok' && verdict.reason.aliasTip && <div className="tip">{s.aliasTip(verdict.reason.aliasTip.mine, verdict.reason.aliasTip.target)}</div>}
            <div className="modal-actions">
              <button className="btn ghost" onClick={() => setWin(null)}>
                {s.stay}
              </button>
              {terminal ? (
                <button className="btn run" autoFocus onClick={() => terminal.onSolved(win.stars, bonus)}>
                  {s.backToIsland} →
                </button>
              ) : next !== null && LEVELS[next].island === level.island ? (
                <button className="btn run" autoFocus onClick={() => onGo(next)}>
                  {s.next} →
                </button>
              ) : (
                <button className="btn run" autoFocus onClick={onBack}>
                  {s.backToMap}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {showTour && (
        <Tour
          s={s}
          targets={['goal', 'editor', 'run', 'target', 'tabs']}
          onDone={() => {
            setShowTour(false);
            onTourDone();
          }}
        />
      )}
    </div>
  );
}

function ResultPanes({ verdict, target, view, setView, s, title }: { verdict: Verdict | null; target: Table; view: 'mine' | 'target'; setView: (v: 'mine' | 'target') => void; s: Strings; title: string }) {
  const mine = verdict?.mine;
  if (!mine) {
    return (
      <div>
        <h3 className="pane-title">🎯 {title}</h3>
        <DataTable table={target} s={s} />
      </div>
    );
  }
  return (
    <>
      <div className="pane-switch" role="tablist">
        <button className={view === 'mine' ? 'on' : ''} onClick={() => setView('mine')}>
          {s.yourResult} · {s.rows(mine.rows.length)}
        </button>
        <button className={view === 'target' ? 'on' : ''} onClick={() => setView('target')}>
          🎯 {s.target} · {s.rows(target.rows.length)}
        </button>
      </div>
      <div className={`panes show-${view}`}>
        <div className="pane pane-mine">
          <h3 className="pane-title">
            {s.yourResult} <span className="muted">· {s.rows(mine.rows.length)}</span>
          </h3>
          <DataTable table={mine} marks={verdict?.marks} s={s} />
        </div>
        <div className="pane pane-target">
          <h3 className="pane-title">
            🎯 {s.target} <span className="muted">· {s.rows(target.rows.length)}</span>
            {verdict?.missing && verdict.missing.length > 0 && <span className="missing-key">+ {s.missingRows}: {verdict.missing.length}</span>}
          </h3>
          <DataTable table={target} missing={verdict?.missing} s={s} />
        </div>
      </div>
    </>
  );
}

function VerdictBanner({ v, s }: { v: Verdict; s: Strings }) {
  if (v.status === 'pass')
    return (
      <div className="banner pass">
        <span className="banner-icon">🎉</span>
        <div>
          <strong>{s.pass}</strong> {s.passSub}
        </div>
      </div>
    );
  if (v.status === 'error' && v.error)
    return (
      <div className="banner error">
        <span className="banner-icon">🧩</span>
        <div>
          <strong>{v.error.title}</strong>
          {v.error.suggestion && <span className="suggest"> {v.error.suggestion}</span>}
          <p>{v.error.help}</p>
          <details>
            <summary>{s.rawError}</summary>
            <code>{v.error.raw}</code>
          </details>
        </div>
      </div>
    );
  if (v.status === 'trap' && v.trap)
    return (
      <div className="banner trap">
        <span className="banner-icon">🪤</span>
        <div>
          <strong>
            {s.trapTitle} {v.trap.title.replace(/^Exam trap: |^Trampa de examen: /, '')}
          </strong>
          <p>
            <Rich text={v.trap.explanation} />
          </p>
        </div>
      </div>
    );
  const r = v.reason;
  let msg: React.ReactNode = '';
  if (r) {
    switch (r.code) {
      case 'cols':
        msg = (
          <>
            {s.reasons.cols(r.mineCount, r.targetCount)}
            {r.missing.length > 0 && <span className="pill miss">{s.reasons.colsMissing(r.missing.join(', '))}</span>}
            {r.extra.length > 0 && <span className="pill extra">{s.reasons.colsExtra(r.extra.join(', '))}</span>}
          </>
        );
        break;
      case 'rows':
        msg = s.reasons.rows(r.mineCount, r.targetCount);
        break;
      case 'values':
        msg = s.reasons.values(r.wrong);
        break;
      case 'order':
        msg = s.reasons.order;
        break;
      case 'peek':
        msg = s.reasons.peek;
        break;
      case 'not-explain':
        msg = s.reasons.notExplain;
        break;
      case 'explain-wrong-query':
        msg = s.reasons.explainWrong;
        break;
      case 'plan-scan':
        msg = s.reasons.planScan;
        break;
      case 'select-on-change':
        msg = s.reasons.selectOnChange;
        break;
    }
  }
  return (
    <div className={`banner ${v.status === 'info' ? 'info' : 'fail'}`}>
      <span className="banner-icon">{v.status === 'info' ? '👀' : '🔍'}</span>
      <div>
        <strong>{v.status === 'info' ? s.infoTitle : s.failTitle}</strong>
        <p>{msg}</p>
        {v.trap && (
          <p className="small">
            <Rich text={v.trap.explanation} />
          </p>
        )}
      </div>
    </div>
  );
}

function TableCard({ t, focus, engine, setup, s, onInsert }: { t: TableInfo; focus: boolean; engine: SqlEngine; setup?: string; s: Strings; onInsert: (x: string) => void }) {
  const [open, setOpen] = useState(focus);
  const [peek, setPeek] = useState<Table | null>(null);
  const togglePeek = () => {
    if (peek) return setPeek(null);
    const db = engine.fresh(setup);
    try {
      setPeek(engine.queryOn(db, `SELECT * FROM ${t.name} LIMIT 8`));
    } finally {
      db.close();
    }
  };
  return (
    <div className={`table-card ${focus ? 'focus' : ''}`}>
      <div className="table-card-head">
        <button className="table-name" onClick={() => onInsert(t.name)} title={s.clickToInsert}>
          🗂️ {t.name}
        </button>
        <span className="muted small">{s.rows(t.rowCount)}</span>
        <button className="link small" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? '▾' : '▸'}
        </button>
      </div>
      {open && (
        <>
          <div className="col-chips">
            {t.columns.map((c) => (
              <button key={c.name} className={`col-chip ${c.pk ? 'pk' : ''}`} onClick={() => onInsert(c.name)} title={c.type}>
                {c.pk && '🔑 '}
                {c.name}
                <span className="col-type">{c.type.replace(/\(.*\)/, '').toLowerCase()}</span>
              </button>
            ))}
          </div>
          <button className="link small" onClick={togglePeek}>
            {peek ? s.hideRows : `👀 ${s.peekRows}`}
          </button>
          {peek && <DataTable table={peek} s={s} compact />}
        </>
      )}
    </div>
  );
}
