import type { Cell, PlanStep, Table } from '../game/engine';
import type { RowMark } from '../game/judge';
import type { Strings } from '../i18n';

function fmt(v: Cell) {
  if (v === null) return <span className="null">NULL</span>;
  if (typeof v === 'number' && !Number.isInteger(v)) return String(Number(v.toFixed(2)));
  return String(v);
}

export function DataTable({
  table,
  marks,
  missing,
  s,
  maxRows = 200,
  compact,
}: {
  table: Table;
  marks?: RowMark[];
  missing?: number[];
  s: Strings;
  maxRows?: number;
  compact?: boolean;
}) {
  if (!table.columns.length) return <div className="empty-table">{s.noRows}</div>;
  const miss = new Set(missing ?? []);
  const showMarks = !!marks || miss.size > 0;
  return (
    <div className={`table-wrap ${compact ? 'compact' : ''}`}>
      <table className="data">
        <thead>
          <tr>
            {showMarks && <th className="mark-col" aria-label="status" />}
            {table.columns.map((c, i) => (
              <th key={i}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.slice(0, maxRows).map((r, i) => {
            const cls = marks ? `row-${marks[i]}` : miss.has(i) ? 'row-missing' : '';
            return (
              <tr key={i} className={cls} style={{ animationDelay: `${Math.min(i, 20) * 18}ms` }} title={miss.has(i) ? s.missingRows : undefined}>
                {showMarks && <td className="mark-col">{marks ? (marks[i] === 'ok' ? '✓' : '✗') : miss.has(i) ? '+' : ''}</td>}
                {r.map((c, j) => (
                  <td key={j}>{fmt(c)}</td>
                ))}
              </tr>
            );
          })}
          {!table.rows.length && (
            <tr>
              <td colSpan={table.columns.length + (showMarks ? 1 : 0)} className="empty-row">
                {s.noRows}
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {table.rows.length > maxRows && <div className="more-rows">+ {table.rows.length - maxRows}</div>}
    </div>
  );
}

const PLAN_ICON: Record<PlanStep['kind'], string> = { scan: '🐢', index: '🐇', covering: '⚡', temp: '🧺' };

export function PlanView({ steps, s }: { steps: PlanStep[]; s: Strings }) {
  if (!steps.length) return <div className="empty-table">—</div>;
  const label = (k: PlanStep['kind']) =>
    k === 'scan' ? [s.planScanLabel, s.planScanDesc] : k === 'covering' ? [s.planCoveringLabel, s.planCoveringDesc] : k === 'index' ? [s.planIndexLabel, s.planIndexDesc] : [s.planTempLabel, s.planTempDesc];
  return (
    <div className="plan">
      {steps.map((p, i) => {
        const [title, desc] = label(p.kind);
        return (
          <div key={i} className={`plan-step plan-${p.kind}`}>
            <div className="plan-icon">{PLAN_ICON[p.kind]}</div>
            <div>
              <div className="plan-title">
                {title} {p.table && <code className="inline-code">{p.table}</code>}
              </div>
              <div className="plan-desc">{desc}</div>
              <div className="plan-detail">{p.detail}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
