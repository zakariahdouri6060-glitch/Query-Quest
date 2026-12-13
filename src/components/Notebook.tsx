import { ISLANDS, LEVELS, type Lang } from '../game/levels';
import type { Progress } from '../store';
import type { Strings } from '../i18n';
import { Rich } from './Rich';

export function Notebook({ p, s, lang, onLevel }: { p: Progress; s: Strings; lang: Lang; onLevel: (i: number) => void }) {
  return (
    <div className="page">
      <h1 className="page-title">📒 {s.notebookTitle}</h1>
      <p className="muted">{s.notebookIntro}</p>
      {ISLANDS.map((isl) => (
        <section key={isl.id} className="note-island" style={{ ['--island' as string]: isl.color }}>
          <h2>
            {isl.emoji} {isl.name[lang]}
          </h2>
          <div className="notes">
            {LEVELS.map((l, i) => ({ l, i }))
              .filter(({ l }) => l.island === isl.id)
              .map(({ l, i }) => {
                const open = (p.levels[l.id] ?? 0) > 0;
                return (
                  <article key={l.id} className={`note card ${open ? '' : 'locked'}`}>
                    <h3>{l.concept[lang]}</h3>
                    {open ? (
                      <>
                        <p>
                          <Rich text={l.lesson.text[lang]} />
                        </p>
                        <pre>{l.lesson.example}</pre>
                        {l.lesson.tip && (
                          <p className="tip small">
                            <Rich text={l.lesson.tip[lang]} />
                          </p>
                        )}
                        <button className="link small" onClick={() => onLevel(i)}>
                          {s.replay}: {l.title[lang]}
                        </button>
                      </>
                    ) : (
                      <p className="muted small">🔒 {s.notebookLocked}</p>
                    )}
                  </article>
                );
              })}
          </div>
        </section>
      ))}
    </div>
  );
}
