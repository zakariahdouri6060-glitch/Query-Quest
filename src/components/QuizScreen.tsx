import { useState } from 'react';
import confetti from 'canvas-confetti';
import { ISLANDS, QUIZZES, type Lang } from '../game/levels';
import type { Strings } from '../i18n';
import { sfx } from '../sound';
import { Pip, Speech } from './Mascot';
import { Rich, Stars } from './Rich';
import { ASSETS, assetUrl } from '../world/assets';

export function QuizScreen({ island, s, lang, onDone, onBack }: { island: number; s: Strings; lang: Lang; onDone: (score: number) => void; onBack: () => void }) {
  const qs = QUIZZES[island];
  const isl = ISLANDS[island];
  const [i, setI] = useState(-1);
  const [chosen, setChosen] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const finished = i >= qs.length;

  const check = () => {
    if (chosen === null) return;
    setChecked(true);
    if (chosen === qs[i].answer) {
      setScore((x) => x + 1);
      sfx.pass();
    } else sfx.fail();
  };
  const next = () => {
    sfx.click();
    const n = i + 1;
    setI(n);
    setChosen(null);
    setChecked(false);
    if (n >= qs.length) {
      onDone(score);
      if (score === qs.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) confetti({ particleCount: 120, spread: 90, origin: { y: 0.4 } });
    }
  };
  const restart = () => {
    setI(0);
    setScore(0);
    setChosen(null);
    setChecked(false);
  };

  return (
    <div className="quiz-screen" style={{ ['--island' as string]: isl.color }}>
      <header className="level-top">
        <button className="btn ghost" onClick={onBack}>
          ← {s.map}
        </button>
        <span className="island-chip">
          {isl.emoji} {isl.name[lang]} · {s.quizTitle}
        </span>
        <span />
      </header>
      <div className="quiz-card card">
        {i === -1 && (
          <>
            <img className="quiz-boss" src={assetUrl(ASSETS.images[`boss-${island}` as keyof typeof ASSETS.images])} alt="" />
            <Speech mood="happy">{s.quizIntro}</Speech>
            <button className="btn run big" autoFocus onClick={() => setI(0)}>
              {s.quizStart}
            </button>
          </>
        )}
        {i >= 0 && !finished && (
          <>
            <div className="quiz-progress">
              {qs.map((_, k) => (
                <span key={k} className={`qdot ${k < i ? 'done' : k === i ? 'current' : ''}`} />
              ))}
            </div>
            <h2 className="quiz-q">
              <Rich text={qs[i].q[lang]} />
            </h2>
            {qs[i].code && <pre className="quiz-code">{qs[i].code}</pre>}
            <div className="options" role="radiogroup">
              {qs[i].options.map((o, k) => {
                const state = checked ? (k === qs[i].answer ? 'right' : k === chosen ? 'wrong' : '') : k === chosen ? 'chosen' : '';
                return (
                  <button key={k} role="radio" aria-checked={chosen === k} className={`option ${state}`} disabled={checked} onClick={() => (sfx.click(), setChosen(k))}>
                    <span className="opt-letter">{'ABC'[k]}</span>
                    <span>
                      <Rich text={o[lang]} />
                    </span>
                  </button>
                );
              })}
            </div>
            {checked && (
              <div className={`banner ${chosen === qs[i].answer ? 'pass' : 'fail'}`}>
                <span className="banner-icon">{chosen === qs[i].answer ? '🎉' : '💡'}</span>
                <div>
                  <strong>{chosen === qs[i].answer ? s.quizCorrect : s.quizWrong}</strong>
                  <p>
                    <Rich text={qs[i].why[lang]} />
                  </p>
                </div>
              </div>
            )}
            <div className="quiz-actions">
              {!checked ? (
                <button className="btn run" disabled={chosen === null} onClick={check}>
                  {s.quizCheck}
                </button>
              ) : (
                <button className="btn run" autoFocus onClick={next}>
                  {i + 1 < qs.length ? s.quizNext : s.quizFinish}
                </button>
              )}
            </div>
          </>
        )}
        {finished && (
          <div className="quiz-end">
            <Pip mood={score === qs.length ? 'wow' : 'happy'} size={96} />
            <h2>{s.quizScore(score, qs.length)}</h2>
            <Stars n={score} max={qs.length} size={40} />
            <div className="modal-actions">
              <button className="btn ghost" onClick={restart}>
                {s.quizRetry}
              </button>
              <button className="btn run" autoFocus onClick={onBack}>
                {s.quizDone}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
