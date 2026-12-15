import { useEffect, useState } from 'react';
import type { Strings } from '../i18n';
import { useBack } from '../backStack';

interface Props {
  s: Strings;
  onClose: () => void;
  /** Called after the player confirms; the save is wiped by the caller. */
  onStartOver: () => void;
}

/** Settings panel: for now one action, wiping the save to replay every level. */
export function SettingsModal({ s, onClose, onStartOver }: Props) {
  const [confirming, setConfirming] = useState(false);
  useBack(() => (confirming ? setConfirming(false) : onClose()));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-back" role="dialog" aria-modal="true" aria-label={s.settings} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal settings-modal">
        {!confirming ? (
          <>
            <h2>⚙️ {s.settings}</h2>
            <p className="muted">{s.startOverInfo}</p>
            <div className="modal-actions">
              <button className="btn coral" onClick={() => setConfirming(true)}>
                ↺ {s.startOver}
              </button>
              <button className="btn ghost" onClick={onClose}>
                {s.cancel}
              </button>
            </div>
          </>
        ) : (
          <>
            <h2>{s.startOver}?</h2>
            <p>{s.startOverBody}</p>
            <div className="modal-actions">
              <button className="btn coral" onClick={onStartOver}>
                {s.startOverConfirm}
              </button>
              <button className="btn ghost" onClick={() => setConfirming(false)}>
                {s.cancel}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
