import { useEffect, useMemo, useRef, useState } from 'react';
import type { Database } from 'sql.js';
import { DB_TABLES, type RunOutput, type SqlEngine } from '../game/engine';
import { explainError, type FriendlyError } from '../game/errors';
import type { Lang } from '../game/levels';
import type { Strings } from '../i18n';
import { sfx } from '../sound';
import { SqlEditor, type SqlEditorHandle } from './SqlEditor';
import { DataTable, PlanView } from './Results';

type DbName = 'aulaclic' | 'EMPRESA1';

export function Sandbox({ engine, s, lang, initial }: { engine: SqlEngine; s: Strings; lang: Lang; initial?: { sql: string; db: DbName } }) {
  const [dbName, setDbName] = useState<DbName>(initial?.db ?? 'aulaclic');
  const [sql, setSql] = useState(initial?.sql ?? 'SELECT * FROM empleados;');
  const [out, setOut] = useState<RunOutput | null>(null);
  const [err, setErr] = useState<FriendlyError | null>(null);
  const [version, setVersion] = useState(0);
  const db = useRef<Database | null>(null);
  const editor = useRef<SqlEditorHandle>(null);

  if (!db.current) db.current = engine.fresh();
  useEffect(() => () => db.current?.close(), []);

  useEffect(() => {
    if (initial) {
      setSql(initial.sql);
      setDbName(initial.db);
    }
  }, [initial]);

  const tables = useMemo(() => engine.describe(db.current!, DB_TABLES[dbName]), [engine, dbName, version]);
  const schema = useMemo(() => Object.fromEntries(tables.map((t) => [t.name, t.columns.map((c) => c.name)])), [tables]);

  const run = () => {
    sfx.run();
    try {
      setOut(engine.run(sql, db.current!));
      setErr(null);
      setVersion((v) => v + 1);
    } catch (e) {
      setErr(explainError(String((e as Error).message), sql, engine, db.current!, DB_TABLES[dbName], lang));
      setOut(null);
      sfx.fail();
    }
  };

  const reset = () => {
    sfx.click();
    db.current?.close();
    db.current = engine.fresh();
    setOut(null);
    setErr(null);
    setVersion((v) => v + 1);
  };

  return (
    <div className="page sandbox">
      <h1 className="page-title">🧪 {s.sandboxTitle}</h1>
      <p className="muted">{s.sandboxIntro}</p>
      <div className="sandbox-grid">
        <aside className="card">
          <div className="seg" role="radiogroup" aria-label={s.database}>
            {(['aulaclic', 'EMPRESA1'] as const).map((d) => (
              <button key={d} role="radio" aria-checked={dbName === d} className={dbName === d ? 'on' : ''} onClick={() => setDbName(d)}>
                {d}
              </button>
            ))}
          </div>
          {tables.map((t) => (
            <div key={t.name} className="table-card">
              <div className="table-card-head">
                <button className="table-name" onClick={() => editor.current?.insert(t.name)}>
                  🗂️ {t.name}
                </button>
                <span className="muted small">{s.rows(t.rowCount)}</span>
              </div>
              <div className="col-chips">
                {t.columns.map((c) => (
                  <button key={c.name} className={`col-chip ${c.pk ? 'pk' : ''}`} onClick={() => editor.current?.insert(c.name)}>
                    {c.pk && '🔑 '}
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button className="btn ghost small" onClick={reset}>
            ↺ {s.sandboxReset}
          </button>
        </aside>
        <main className="work">
          <section className="card editor-card">
            <SqlEditor ref={editor} value={sql} onChange={setSql} onRun={run} schema={schema} />
            <div className="editor-actions">
              <button className="btn run" onClick={run}>
                ▶ {s.run}
              </button>
              <span className="muted small">{s.ctrlEnter}</span>
            </div>
          </section>
          <section className="card results">
            {err && (
              <div className="banner error">
                <span className="banner-icon">🧩</span>
                <div>
                  <strong>{err.title}</strong>
                  {err.suggestion && <span className="suggest"> {err.suggestion}</span>}
                  <p>{err.help}</p>
                  <details>
                    <summary>{s.rawError}</summary>
                    <code>{err.raw}</code>
                  </details>
                </div>
              </div>
            )}
            {out?.kind === 'CHANGE' && <div className="banner pass"><span className="banner-icon">✅</span><div><strong>{s.changedRows(out.changes)}</strong></div></div>}
            {out?.kind === 'EXPLAIN' && <PlanView steps={out.plan} s={s} />}
            {out?.kind === 'SELECT' && <DataTable table={out.result} s={s} />}
          </section>
        </main>
      </div>
    </div>
  );
}
