import { useEffect, useRef, useState } from 'react';
import { DIFFICULTIES, RULES, type Difficulty } from '../game/difficulty';
import type { Strings } from '../i18n';
import { ASSETS, assetUrl } from '../world/assets';
import { useBack } from '../backStack';
import { isBlank } from '../game/blankMode';

interface Props {
  s: Strings;
  difficulty: Difficulty | null;
  /** Open straight on the difficulty cards (from the nav's Difficulty button). */
  choose?: boolean;
  onChoose: (d: Difficulty) => void;
  onPlay: () => void;
  onPractice: () => void;
}

const BADGE: Record<Difficulty, string> = { easy: '🌞', normal: '🛡️', hard: '🔥' };

export function TitleScreen({ s, difficulty, choose = false, onChoose, onPlay, onPractice }: Props) {
  const [picking, setPicking] = useState(choose);
  useBack(() => setPicking(false), picking);
  // Focus Play for keyboard players without scrolling: on a short phone screen autoFocus would scroll the page down.
  const playRef = useRef<HTMLButtonElement>(null);
  useEffect(() => playRef.current?.focus({ preventScroll: true }), []);

  const play = () => (difficulty ? onPlay() : setPicking(true));

  return (
    <div className="title-screen">
      <div className="title-hero">
        <img className="title-pip" src={assetUrl(ASSETS.images['pip-front'])} alt="" />
        <h1 className="title-logo" aria-label="Query Quest">
          <span>QUERY</span>
          <span>QUEST</span>
        </h1>
        <p className="title-tag">{s.welcome}</p>
        <div className="title-actions">
          <button ref={playRef} className="btn run big" onClick={play}>
            ▶ {s.play}
          </button>
          <button className="btn ghost" onClick={() => setPicking(true)}>
            {s.difficulty}: {difficulty ? s.difficultyNames[difficulty] : '—'}
          </button>
          <button className="link" onClick={onPractice}>
            {s.practice}
          </button>
        </div>
        <p className="muted small">{s.howToPlay}</p>
      </div>

      {picking && (
        <div className="modal-back" role="dialog" aria-modal="true" aria-label={s.chooseDifficulty}>
          <div className="modal difficulty-modal">
            <h2>{s.chooseDifficulty}</h2>
            <div className="difficulty-cards">
              {DIFFICULTIES.map((d) => {
                const r = RULES[d];
                return (
                  <button
                    key={d}
                    className={`difficulty-card ${d} ${difficulty === d ? 'on' : ''}`}
                    aria-pressed={difficulty === d}
                    onClick={() => {
                      onChoose(d);
                      setPicking(false);
                      onPlay();
                    }}
                  >
                    <span className="difficulty-badge" aria-hidden="true">
                      {BADGE[d]}
                    </span>
                    <strong>{s.difficultyNames[d]}</strong>
                    <ul>
                      <li>{s.ruleHearts(r.hearts)}</li>
                      <li>{s.ruleEnemies(r.enemySpeed)}</li>
                      <li>{s.ruleFall(r.fallDamage)}</li>
                      <li>{s.ruleHints(r.hintSteps, r.hintGemCost)}</li>
                      <li>{s.ruleTimer(r.timerSec)}</li>
                      <li>{s.ruleEditor(isBlank(d))}</li>
                      <li>{s.ruleTraps(r.trapMode)}</li>
                    </ul>
                  </button>
                );
              })}
            </div>
            {difficulty && (
              <button className="btn ghost" onClick={() => setPicking(false)}>
                ✕
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
