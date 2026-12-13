import { useEffect, useRef, useState } from 'react';
import type { Strings } from '../i18n';
import type { Bus } from '../world/bus';

type Key = 'left' | 'right' | 'jump' | 'use';

/** On-screen buttons for touch devices; they drive the game through the bus. */
export function TouchPad({ bus, s }: { bus: Bus; s: Strings }) {
  const [coarse] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches);
  const state = useRef<Record<Key, boolean>>({ left: false, right: false, jump: false, use: false });
  const set = (k: Key, v: boolean) => {
    state.current = { ...state.current, [k]: v };
    bus.emit({ t: 'input', ...state.current });
  };
  useEffect(() => () => bus.emit({ t: 'input', left: false, right: false, jump: false, use: false }), [bus]);
  if (!coarse) return null;
  const btn = (k: Key, label: string, cls: string) => (
    <button
      className={`touch-btn ${cls}`}
      aria-label={label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        set(k, true);
      }}
      onPointerUp={() => set(k, false)}
      onPointerCancel={() => set(k, false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );
  return (
    <div className="touchpad">
      <div className="touch-group">
        {btn('left', '◀', 'dir')}
        {btn('right', '▶', 'dir')}
      </div>
      <div className="touch-group">
        {btn('use', s.touchUse, 'use')}
        {btn('jump', s.touchJump, 'jump')}
      </div>
    </div>
  );
}
