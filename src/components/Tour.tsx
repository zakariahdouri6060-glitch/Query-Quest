import { useEffect, useLayoutEffect, useState } from 'react';
import type { Strings } from '../i18n';
import { Pip } from './Mascot';
import { useBack } from '../backStack';

/** Coach marks: spotlights one [data-tour] element at a time. */
export function Tour({ s, targets, onDone }: { s: Strings; targets: string[]; onDone: () => void }) {
  useBack(onDone);
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  useLayoutEffect(() => {
    const el = document.querySelector(`[data-tour="${targets[step]}"]`);
    if (!el) return setRect(null);
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const measure = () => setRect(el.getBoundingClientRect());
    measure();
    const id = setTimeout(measure, 350);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      clearTimeout(id);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [step, targets]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onDone();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDone]);

  const info = s.tour[step];
  const last = step === targets.length - 1;
  const pad = 8;
  const below = rect ? rect.bottom + 220 < window.innerHeight : true;
  const cardStyle: React.CSSProperties = rect
    ? {
        top: below ? rect.bottom + pad + 12 : Math.max(12, rect.top - pad - 12 - 190),
        left: Math.min(Math.max(12, rect.left), window.innerWidth - 352),
      }
    : { top: '40%', left: '50%', transform: 'translateX(-50%)' };

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={info.title}>
      {rect && (
        <div
          className="tour-spot"
          style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }}
        />
      )}
      <div className="tour-card" style={cardStyle}>
        <div className="tour-head">
          <Pip mood={last ? 'wow' : 'happy'} size={48} />
          <div>
            <div className="tour-step">
              {step + 1} / {targets.length}
            </div>
            <h3>{info.title}</h3>
          </div>
        </div>
        <p>{info.body}</p>
        <div className="tour-actions">
          <button className="btn ghost small" onClick={onDone}>
            {s.tourSkip}
          </button>
          <button className="btn run small" autoFocus onClick={() => (last ? onDone() : setStep(step + 1))}>
            {last ? s.tourDone : s.tourNext}
          </button>
        </div>
      </div>
    </div>
  );
}
