import { useEffect, useRef } from 'react';
import { ISLANDS, LEVELS, QUIZZES, type Lang } from '../game/levels';
import { islandDone, isUnlocked, nextLevelIndex, rankIndex, type Progress } from '../store';
import type { Strings } from '../i18n';
import { Pip, Speech } from './Mascot';
import { Stars } from './Rich';

interface Props {
  p: Progress;
  s: Strings;
  lang: Lang;
  onLevel: (i: number) => void;
  onQuiz: (island: number) => void;
}

/** Simple island art: a different landmark per island. */
function IslandArt({ id, color }: { id: number; color: string }) {
  const landmark = [
    // beach: umbrella
    <g key="b">
      <path d="M60 18v30" stroke="#1E2A4A" strokeWidth="3" />
      <path d="M38 26q22-22 44 0z" fill="#FF6B5B" stroke="#1E2A4A" strokeWidth="2.5" />
      <path d="M52 26q8-14 16 0" fill="#fff" opacity="0.7" />
    </g>,
    // magnifier
    <g key="f">
      <circle cx="56" cy="28" r="13" fill="#E9FBF8" stroke="#1E2A4A" strokeWidth="3" />
      <path d="M66 38l10 10" stroke="#1E2A4A" strokeWidth="5" strokeLinecap="round" />
    </g>,
    // palm trees
    <g key="j">
      <path d="M50 48q-2-18 6-30" stroke="#8B5E34" strokeWidth="4" fill="none" />
      <path d="M56 18q-14-6-20 4M56 18q12-8 20 2M56 18q-4 -12 -14 -12M56 18q8-10 16-8" stroke="#2E8B4E" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M70 48q0-12 4-20" stroke="#8B5E34" strokeWidth="3" fill="none" />
      <path d="M74 28q-8-4-12 2M74 28q8-6 12 0" stroke="#2E8B4E" strokeWidth="4" fill="none" strokeLinecap="round" />
    </g>,
    // volcano
    <g key="v">
      <path d="M32 48l16-30h16l16 30z" fill="#8A5A44" stroke="#1E2A4A" strokeWidth="2.5" />
      <path d="M48 18q8 8 16 0l-3 10q-5-4-10 0z" fill="#FF6B5B" />
      <circle cx="52" cy="9" r="4" fill="#C9C9D6" />
      <circle cx="60" cy="5" r="5" fill="#DADAE5" />
    </g>,
    // cave
    <g key="c">
      <path d="M30 48q2-34 30-34t30 34z" fill="#6A5BC4" stroke="#1E2A4A" strokeWidth="2.5" />
      <path d="M48 48q0-16 12-16t12 16z" fill="#1E2A4A" />
    </g>,
    // mountain + flag
    <g key="m">
      <path d="M26 48l22-34 12 16 8-10 22 28z" fill="#3A7BD5" stroke="#1E2A4A" strokeWidth="2.5" />
      <path d="M42 24l6-10 6 8z" fill="#fff" />
      <path d="M48 14V2" stroke="#1E2A4A" strokeWidth="2" />
      <path d="M48 2l10 4-10 4z" fill="#FFC93C" stroke="#1E2A4A" strokeWidth="1.5" />
    </g>,
  ][id];
  return (
    <svg viewBox="0 0 120 64" className="island-art" aria-hidden="true">
      <ellipse cx="60" cy="54" rx="56" ry="9" fill="#fff" opacity="0.35" />
      <ellipse cx="60" cy="50" rx="48" ry="10" fill="#FFE7A8" stroke="#1E2A4A" strokeWidth="2.5" />
      <ellipse cx="60" cy="48" rx="34" ry="5" fill={color} opacity="0.35" />
      {landmark}
    </svg>
  );
}

export function MapScreen({ p, s, lang, onLevel, onQuiz }: Props) {
  const nextIdx = nextLevelIndex(p);
  const currentRef = useRef<HTMLButtonElement>(null);
  const doneCount = LEVELS.filter((l) => p.levels[l.id] > 0).length;
  const allDone = doneCount === LEVELS.length;

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'center' });
  }, []);

  return (
    <div className="map">
      <div className="map-hero">
        <Speech mood="happy" size={84}>
          {doneCount === 0 ? s.welcome : allDone ? s.allDone : s.welcomeBack(LEVELS[nextIdx].title[lang])}
        </Speech>
        <div className="map-stats">
          <div className="stat">
            <div className="stat-big">{s.ranks[rankIndex(p)]}</div>
            <div className="bar">
              <div className="bar-fill" style={{ width: `${(doneCount / LEVELS.length) * 100}%` }} />
            </div>
            <div className="muted small">{s.progressLabel(doneCount, LEVELS.length)}</div>
          </div>
          {!allDone && (
            <button className="btn run big" onClick={() => onLevel(nextIdx)}>
              ▶ {doneCount === 0 ? s.start : s.continue}
            </button>
          )}
        </div>
      </div>

      <div className="sea">
        {ISLANDS.map((isl) => {
          const levels = LEVELS.map((l, i) => ({ l, i })).filter(({ l }) => l.island === isl.id);
          const locked = !isUnlocked(p, levels[0].i);
          const done = islandDone(p, isl.id);
          const quiz = QUIZZES[isl.id];
          return (
            <section key={isl.id} className={`island ${locked ? 'locked' : ''}`} style={{ ['--island' as string]: isl.color }}>
              <header className="island-head">
                <IslandArt id={isl.id} color={isl.color} />
                <div>
                  <h2>{isl.name[lang]}</h2>
                  <p>{locked ? `🔒 ${s.islandLocked}` : isl.blurb[lang]}</p>
                </div>
                {done && <span className="island-done">✓</span>}
              </header>
              <div className="path">
                {levels.map(({ l, i }, k) => {
                  const unlocked = isUnlocked(p, i);
                  const stars = p.levels[l.id] ?? 0;
                  const current = i === nextIdx && !allDone;
                  const offset = Math.sin(k * 1.15) * 34;
                  return (
                    <div key={l.id} className="node-wrap" style={{ transform: `translateX(${offset}%)` }}>
                      {current && (
                        <div className="node-pip">
                          <Pip size={46} />
                          <span>{s.startHere}</span>
                        </div>
                      )}
                      <button
                        ref={current ? currentRef : undefined}
                        className={`node ${stars ? 'done' : ''} ${current ? 'current' : ''}`}
                        disabled={!unlocked}
                        onClick={() => onLevel(i)}
                        aria-label={`${s.level} ${i + 1}: ${l.title[lang]}`}
                      >
                        {unlocked ? i + 1 : '🔒'}
                      </button>
                      <div className="node-label">
                        <span>{l.title[lang]}</span>
                        {stars > 0 && <Stars n={stars} size={14} />}
                      </div>
                    </div>
                  );
                })}
                {quiz && (
                  <div className="node-wrap" style={{ transform: `translateX(${Math.sin(levels.length * 1.15) * 34}%)` }}>
                    <button className={`node quiz ${p.quizzes[isl.id] ? 'done' : ''}`} disabled={!done} onClick={() => onQuiz(isl.id)} aria-label={s.quizNode}>
                      {done ? '🎁' : '🔒'}
                    </button>
                    <div className="node-label">
                      <span>{s.quizNode}</span>
                      {p.quizzes[isl.id] !== undefined && <Stars n={p.quizzes[isl.id]} size={14} />}
                    </div>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
