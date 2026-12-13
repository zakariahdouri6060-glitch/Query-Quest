export type Mood = 'happy' | 'think' | 'wow' | 'oops';

/** Pip: a friendly database cylinder with a sailor cap. Original character. */
export function Pip({ mood = 'happy', size = 72 }: { mood?: Mood; size?: number }) {
  const eyes =
    mood === 'wow' ? (
      <>
        <path d="M24 37q4-6 8 0" className="pip-line" />
        <path d="M40 37q4-6 8 0" className="pip-line" />
      </>
    ) : mood === 'oops' ? (
      <>
        <path d="M24 33l7 6M31 33l-7 6" className="pip-line" />
        <path d="M41 33l7 6M48 33l-7 6" className="pip-line" />
      </>
    ) : (
      <>
        <ellipse cx="28" cy="36" rx="3.6" ry={mood === 'think' ? 2.4 : 4.2} fill="#1E2A4A" />
        <ellipse cx="44" cy="36" rx="3.6" ry={mood === 'think' ? 2.4 : 4.2} fill="#1E2A4A" />
        <circle cx="29.3" cy="34.4" r="1.2" fill="#fff" />
        <circle cx="45.3" cy="34.4" r="1.2" fill="#fff" />
      </>
    );
  const mouth =
    mood === 'wow' ? (
      <path d="M29 45q7 9 14 0z" fill="#1E2A4A" />
    ) : mood === 'oops' ? (
      <path d="M30 48q6-4 12 0" className="pip-line" />
    ) : mood === 'think' ? (
      <path d="M31 47h10" className="pip-line" />
    ) : (
      <path d="M30 45q6 6 12 0" className="pip-line" />
    );
  return (
    <svg className={`pip pip-${mood}`} width={size} height={size} viewBox="0 0 72 72" aria-hidden="true">
      <ellipse cx="36" cy="66" rx="20" ry="3.5" fill="#1E2A4A" opacity="0.12" />
      <path d="M14 22v34c0 5 10 9 22 9s22-4 22-9V22" fill="#1FB5A8" stroke="#1E2A4A" strokeWidth="2.5" />
      <path d="M14 40c0 5 10 9 22 9s22-4 22-9" fill="none" stroke="#0E7C86" strokeWidth="2" opacity="0.5" />
      <ellipse cx="36" cy="22" rx="22" ry="8" fill="#7FE0D6" stroke="#1E2A4A" strokeWidth="2.5" />
      {/* sailor cap */}
      <path d="M24 19c0-7 5.5-11 12-11s12 4 12 11c-4 2-20 2-24 0z" fill="#fff" stroke="#1E2A4A" strokeWidth="2.5" />
      <path d="M24.5 17.5c4 2 19 2 23 0" stroke="#FF6B5B" strokeWidth="3" fill="none" />
      <circle cx="36" cy="7.5" r="2.6" fill="#FF6B5B" stroke="#1E2A4A" strokeWidth="1.5" />
      <circle cx="21" cy="43" r="3.2" fill="#FF9C8F" opacity="0.6" />
      <circle cx="51" cy="43" r="3.2" fill="#FF9C8F" opacity="0.6" />
      {eyes}
      {mouth}
    </svg>
  );
}

export function Speech({ mood, children, size = 64 }: { mood?: Mood; children: React.ReactNode; size?: number }) {
  return (
    <div className="speech">
      <Pip mood={mood} size={size} />
      <div className="speech-bubble">{children}</div>
    </div>
  );
}
