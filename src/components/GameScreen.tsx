import { useEffect, useMemo, useRef, useState } from 'react';
import { useBack } from '../backStack';
import type { SqlEngine } from '../game/engine';
import { RULES, TIME_BONUS_XP } from '../game/difficulty';
import { openVisit, withHints, type TerminalMemory } from '../game/terminalMemory';
import { ISLANDS, LEVELS, type Lang } from '../game/levels';
import type { Strings } from '../i18n';
import { hasBossQuiz, type Progress } from '../store';
import { sfx } from '../sound';
import { createBus } from '../world/bus';
import { PhaserStage } from '../world/PhaserStage';
import type { RunState } from '../world/playerRules';
import { stagesFor } from '../world/stages';
import { Hud } from './Hud';
import { LevelScreen } from './LevelScreen';
import { Pip } from './Mascot';
import { TouchPad } from './TouchPad';

export interface GameActions {
  completeLevel: (id: string, stars: number) => number;
  markTerminal: (stageId: string, levelId: string) => void;
  clearStage: (stageId: string) => void;
  addGems: (n: number) => void;
  spendGems: (n: number) => boolean;
  update: (fn: (p: Progress) => Progress) => void;
}

interface Props {
  island: number;
  stageIndex: number;
  engine: SqlEngine;
  p: Progress;
  s: Strings;
  lang: Lang;
  actions: GameActions;
  /** Back to the world map. */
  onWorld: () => void;
  /** After the stage is cleared: go to the next stage or the island's boss quiz. */
  onNext: () => void;
}

export function GameScreen({ island, stageIndex, engine, p, s, lang, actions, onWorld, onNext }: Props) {
  const [bus] = useState(createBus);
  const stage = useMemo(() => stagesFor(island)[stageIndex], [island, stageIndex]);
  const rules = useMemo(() => RULES[p.difficulty ?? 'normal'], [p.difficulty]);
  const solvedAtStart = p.stages[stage.id]?.solved ?? [];
  const [run, setRun] = useState<RunState | null>(null);
  const [ready, setReady] = useState(false);
  const [terminalLevel, setTerminalLevel] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [cleared, setCleared] = useState(false);
  const lastGems = useRef(0);
  // Bought hints and the Hard timer survive closing and reopening a terminal during this stage visit.
  const memory = useRef<TerminalMemory>({});
  const act = useRef(actions);
  act.current = actions;

  useEffect(() => {
    setReady(false);
    setCleared(false);
    setTerminalLevel(null);
    lastGems.current = 0;
    memory.current = {};
  }, [stage.id]);

  useEffect(() => {
    const onReady = () => setReady(true);
    const onRun = (e: { state: RunState }) => {
      setRun(e.state);
      const gained = e.state.gems - lastGems.current;
      lastGems.current = e.state.gems;
      if (gained > 0) {
        act.current.addGems(gained);
        sfx.star(0);
      }
    };
    const onTerminal = (e: { levelId: string }) => {
      sfx.click();
      memory.current = openVisit(memory.current, e.levelId, Date.now())[0];
      setTerminalLevel(e.levelId);
    };
    const onExit = () => {
      act.current.clearStage(stage.id);
      sfx.pass();
      bus.emit({ t: 'pause', paused: true });
      setCleared(true);
    };
    bus.on('ready', onReady);
    bus.on('run', onRun);
    bus.on('terminal', onTerminal);
    bus.on('exit', onExit);
    return () => {
      bus.off('ready', onReady);
      bus.off('run', onRun);
      bus.off('terminal', onTerminal);
      bus.off('exit', onExit);
    };
  }, [bus, stage.id]);

  const closeTerminal = () => {
    setTerminalLevel(null);
    bus.emit({ t: 'pause', paused: false });
  };

  const togglePause = () => {
    const next = !paused;
    setPaused(next);
    bus.emit({ t: 'pause', paused: next });
  };

  // Back closes the terminal, leaves a cleared stage, otherwise pauses / resumes.
  useBack(() => (terminalLevel ? closeTerminal() : cleared ? onWorld() : togglePause()));

  const levelIndex = terminalLevel ? LEVELS.findIndex((l) => l.id === terminalLevel) : -1;
  const isl = ISLANDS[island];
  const stages = stagesFor(island);

  return (
    <div className="game-screen" style={{ ['--island' as string]: isl.color }}>
      <PhaserStage key={stage.id} stage={stage} rules={rules} solved={solvedAtStart} bus={bus} />
      <Hud
        run={run}
        gems={p.gems}
        title={`${isl.emoji} ${isl.name[lang]} · ${stageIndex + 1}/${stages.length}`}
        sound={p.sound}
        s={s}
        onPause={togglePause}
        onSound={() => actions.update((x) => ({ ...x, sound: !x.sound }))}
        onMap={onWorld}
      />
      {!terminalLevel && !paused && !cleared && <TouchPad bus={bus} s={s} />}
      <div className="rotate-hint">📱↻ {s.rotateHint}</div>

      {!ready && (
        <div className="game-cover">
          <Pip mood="think" size={96} />
          <p>{s.loadingWorld}</p>
          <p className="muted small">{s.howToPlay}</p>
        </div>
      )}

      {paused && (
        <div className="modal-back" role="dialog" aria-modal="true">
          <div className="modal">
            <Pip mood="happy" size={80} />
            <h2>{s.paused}</h2>
            <p className="muted">{s.howToPlay}</p>
            <div className="modal-actions">
              <button className="btn ghost" onClick={onWorld}>
                {s.map}
              </button>
              <button className="btn run" autoFocus onClick={togglePause}>
                {s.resume}
              </button>
            </div>
          </div>
        </div>
      )}

      {cleared && (
        <div className="modal-back" role="dialog" aria-modal="true">
          <div className="modal win">
            <Pip mood="wow" size={96} />
            <h2>{s.stageCleared}</h2>
            <div className="modal-actions">
              <button className="btn ghost" onClick={onWorld}>
                {s.map}
              </button>
              <button className="btn run" autoFocus onClick={onNext}>
                {stageIndex + 1 < stages.length ? s.nextLand : hasBossQuiz(island) ? s.bossQuiz : s.worldTitle} →
              </button>
            </div>
          </div>
        </div>
      )}

      {levelIndex >= 0 && (
        <div className="terminal-overlay">
          <LevelScreen
            index={levelIndex}
            engine={engine}
            p={p}
            s={s}
            lang={lang}
            onBack={closeTerminal}
            onGo={() => undefined}
            onComplete={(id, stars) => {
              // The world opens as soon as the level is solved, even if the player closes the card with "Stay".
              const xp = actions.completeLevel(id, stars);
              actions.markTerminal(stage.id, id);
              bus.emit({ t: 'solved', levelId: id });
              return xp;
            }}
            onDraft={(id, sql) => actions.update((x) => ({ ...x, drafts: { ...x.drafts, [id]: sql } }))}
            onTourDone={() => actions.update((x) => ({ ...x, tourDone: true }))}
            onTryExample={() => undefined}
            terminal={{
              rules,
              gems: p.gems,
              onSpendGems: actions.spendGems,
              visit: memory.current[terminalLevel!],
              onHints: (n) => {
                memory.current = withHints(memory.current, terminalLevel!, n);
              },
              onSolved: (_stars, bonus) => {
                if (bonus) actions.update((x) => ({ ...x, xp: x.xp + TIME_BONUS_XP }));
                closeTerminal();
              },
              onClose: closeTerminal,
            }}
          />
        </div>
      )}
    </div>
  );
}
