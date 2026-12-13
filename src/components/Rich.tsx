import { Fragment, type ReactNode } from 'react';

/** Tiny formatter: `code`, **bold**, and line breaks. */
export function Rich({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <>
      {lines.map((line, li) => {
        const parts: ReactNode[] = [];
        const re = /(`[^`]+`|\*\*[^*]+\*\*)/g;
        let last = 0;
        let m: RegExpExecArray | null;
        while ((m = re.exec(line))) {
          if (m.index > last) parts.push(line.slice(last, m.index));
          const tok = m[0];
          parts.push(
            tok.startsWith('`') ? (
              <code key={m.index} className="inline-code">
                {tok.slice(1, -1)}
              </code>
            ) : (
              <strong key={m.index}>{tok.slice(2, -2)}</strong>
            )
          );
          last = m.index + tok.length;
        }
        if (last < line.length) parts.push(line.slice(last));
        return (
          <Fragment key={li}>
            {li > 0 && <br />}
            {parts}
          </Fragment>
        );
      })}
    </>
  );
}

export function Stars({ n, size = 18, max = 3 }: { n: number; size?: number; max?: number }) {
  return (
    <span className="stars" aria-label={`${n} / ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" className={i < n ? 'star on' : 'star'}>
          <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" />
        </svg>
      ))}
    </span>
  );
}
