import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { AULACLIC_INIT_SQL, EMPRESA1_INIT_SQL } from './schema';

export type Cell = string | number | null;
export interface Table {
  columns: string[];
  rows: Cell[][];
}

export type StatementKind = 'SELECT' | 'EXPLAIN' | 'CHANGE';

export interface PlanStep {
  detail: string;
  table: string;
  kind: 'scan' | 'index' | 'covering' | 'temp';
}

export interface RunOutput {
  kind: StatementKind;
  result: Table;
  plan: PlanStep[];
  changes: number;
  ms: number;
}

export interface ColumnInfo {
  name: string;
  type: string;
  pk: boolean;
}
export interface TableInfo {
  name: string;
  columns: ColumnInfo[];
  rowCount: number;
}

export const DB_TABLES: Record<'aulaclic' | 'EMPRESA1', string[]> = {
  aulaclic: ['oficinas', 'empleados', 'clientes', 'productos', 'pedidos'],
  EMPRESA1: ['EMPRESA', 'APLICACION', 'USUARIO', 'SUSCRIPCION', 'LOG'],
};

function findMatchingParen(str: string, openIdx: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = openIdx; i < str.length; i++) {
    const ch = str[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') quote = ch;
    else if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function literal(v: unknown): string {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return String(v);
  return `'${String(v).replace(/'/g, "''")}'`;
}

function registerMariaDbFunctions(db: Database) {
  const today = () => new Date().toISOString().slice(0, 10);
  db.create_function('CURDATE', today);
  db.create_function('CURRENT_DATE', today);
  db.create_function('NOW', () => new Date().toISOString().slice(0, 19).replace('T', ' '));
  db.create_function('DATEDIFF', (a: unknown, b: unknown) => {
    if (!a || !b) return null;
    const d1 = Date.parse(String(a));
    const d2 = Date.parse(String(b));
    if (Number.isNaN(d1) || Number.isNaN(d2)) return null;
    return Math.round((d1 - d2) / 86400000);
  });
  const part = (re: RegExp) => (d: unknown) => {
    if (!d) return null;
    const m = String(d).match(re);
    return m ? Number(m[1]) : null;
  };
  db.create_function('YEAR', part(/^(\d{4})/));
  db.create_function('MONTH', part(/^\d{4}-(\d{2})/));
  db.create_function('DAY', part(/^\d{4}-\d{2}-(\d{2})/));
  db.create_function('CONCAT', (...args: unknown[]) =>
    args.some((a) => a === null || a === undefined) ? null : args.map(String).join('')
  );
}

/** Strip comments so detection regexes see only real SQL. */
export function stripComments(sql: string): string {
  return sql.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ');
}

export class SqlEngine {
  private SQL: SqlJsStatic | null = null;
  db: Database | null = null;
  private locate?: (file: string) => string;

  constructor(locate?: (file: string) => string) {
    this.locate = locate;
  }

  async load(): Promise<void> {
    if (this.SQL) return;
    this.SQL = await initSqlJs(this.locate ? { locateFile: this.locate } : undefined);
  }

  /** Fresh copy of both exam databases plus an optional level setup script. */
  fresh(setup?: string): Database {
    if (!this.SQL) throw new Error('Engine not loaded');
    const db = new this.SQL.Database();
    registerMariaDbFunctions(db);
    db.run(AULACLIC_INIT_SQL);
    db.run(EMPRESA1_INIT_SQL);
    db.run(`CREATE VIEW vista_representantes AS
      SELECT numemp, nombre, oficina, ventas FROM empleados WHERE titulo = 'Representante';`);
    if (setup) db.run(this.translate(db, setup));
    return db;
  }

  reset(setup?: string) {
    this.db?.close();
    this.db = this.fresh(setup);
  }

  /** Translate MariaDB-only syntax into SQLite. */
  translate(db: Database, raw: string): string {
    let sql = stripComments(raw).trim().replace(/;+\s*$/, '');
    const view = sql.match(/^(?:CREATE\s+OR\s+REPLACE|ALTER)\s+VIEW\s+(\w+)\s+AS\s+([\s\S]+)$/i);
    if (view) return `DROP VIEW IF EXISTS ${view[1]}; CREATE VIEW ${view[1]} AS ${view[2]}`;

    const re = /([A-Za-z_][\w.]*)\s*(>=|<=|<>|!=|=|>|<)\s*(ANY|SOME|ALL)\s*\(/i;
    for (let guard = 0; guard < 8; guard++) {
      const m = sql.match(re);
      if (!m || m.index === undefined) break;
      const open = m.index + m[0].length - 1;
      const close = findMatchingParen(sql, open);
      if (close === -1) break;
      const [, lhs, op, q] = m;
      const isAll = q.toUpperCase() === 'ALL';
      const inner = sql.slice(open + 1, close);
      if (!inner.trim()) break; // let SQLite report the empty brackets
      const sub = db.exec(inner);
      const vals = sub.length ? sub[0].values.map((r) => r[0]).filter((v) => v !== null) : [];
      const replacement = vals.length
        ? `(${vals.map((v) => `${lhs} ${op} ${literal(v)}`).join(isAll ? ' AND ' : ' OR ')})`
        : isAll
          ? '1=1'
          : '1=0';
      sql = sql.slice(0, m.index) + replacement + sql.slice(close + 1);
    }
    return sql;
  }

  static kindOf(sql: string): StatementKind {
    const s = stripComments(sql).trim().toUpperCase();
    if (s.startsWith('EXPLAIN')) return 'EXPLAIN';
    if (/^(SELECT|WITH)\b/.test(s)) return 'SELECT';
    return 'CHANGE';
  }

  static parsePlan(rows: unknown[][]): PlanStep[] {
    return rows.map((r) => {
      const detail = String(r[3] ?? '');
      const t = detail.match(/\b(?:SCAN|SEARCH)\s+(\w+)/i)?.[1] ?? '';
      let kind: PlanStep['kind'] = 'temp';
      if (/COVERING INDEX/i.test(detail)) kind = 'covering';
      else if (/^SEARCH|USING INDEX|PRIMARY KEY/i.test(detail)) kind = 'index';
      else if (/^SCAN/i.test(detail)) kind = 'scan';
      return { detail, table: t, kind };
    });
  }

  planFor(db: Database, sql: string): PlanStep[] {
    try {
      const res = db.exec(`EXPLAIN QUERY PLAN ${this.translate(db, sql)}`);
      return res.length ? SqlEngine.parsePlan(res[0].values) : [];
    } catch {
      return [];
    }
  }

  static toTable(res: { columns: string[]; values: unknown[][] }[]): Table {
    if (!res.length) return { columns: [], rows: [] };
    const last = res[res.length - 1];
    return {
      columns: last.columns,
      rows: last.values.map((row) =>
        row.map((c) => (c instanceof Uint8Array ? '[BLOB]' : c === undefined ? null : (c as Cell)))
      ),
    };
  }

  queryOn(db: Database, sql: string): Table {
    const translated = this.translate(db, sql);
    const table = SqlEngine.toTable(db.exec(translated));
    if (!table.columns.length) {
      // sql.js returns nothing for zero-row results; recover the column names.
      try {
        const stmt = db.prepare(translated);
        table.columns = stmt.getColumnNames();
        stmt.free();
      } catch {
        /* multi-statement input: leave empty */
      }
    }
    return table;
  }

  run(sql: string, db: Database = this.db!): RunOutput {
    const t0 = performance.now();
    const kind = SqlEngine.kindOf(sql);
    if (kind === 'EXPLAIN') {
      const target = stripComments(sql).trim().replace(/^EXPLAIN\s+/i, '');
      const plan = this.planFor(db, target);
      if (!plan.length) db.exec(this.translate(db, target)); // surface the real error
      return {
        kind,
        plan,
        changes: 0,
        ms: performance.now() - t0,
        result: {
          columns: ['table', 'type', 'Extra'],
          rows: plan.map((p) => [
            p.table || '—',
            p.kind === 'scan' ? 'ALL' : p.kind === 'temp' ? 'temporary' : p.kind === 'covering' ? 'index' : 'ref',
            p.kind === 'covering' ? 'Using where; Using index' : p.kind === 'scan' ? 'Using where' : p.kind === 'temp' ? 'Using filesort' : 'Using index condition',
          ]),
        },
      };
    }
    if (kind === 'CHANGE') {
      db.run(this.translate(db, sql));
      const changes = db.getRowsModified();
      return { kind, plan: [], changes, ms: performance.now() - t0, result: { columns: [], rows: [] } };
    }
    const result = this.queryOn(db, sql);
    return { kind, plan: this.planFor(db, sql), changes: 0, ms: performance.now() - t0, result };
  }

  describe(db: Database, names: string[]): TableInfo[] {
    const objs = db.exec("SELECT name FROM sqlite_master WHERE type IN ('table','view') ORDER BY name");
    const all = objs.length ? objs[0].values.map((r) => String(r[0])) : [];
    const extra = all.filter((n) => !names.includes(n) && !DB_TABLES.aulaclic.includes(n) && !DB_TABLES.EMPRESA1.includes(n));
    return [...names, ...extra].filter((n) => all.includes(n)).map((name) => {
      const info = db.exec(`PRAGMA table_info(${name})`);
      const count = db.exec(`SELECT COUNT(*) FROM ${name}`);
      return {
        name,
        rowCount: Number(count[0]?.values[0][0] ?? 0),
        columns: info.length
          ? info[0].values.map((r) => ({
              name: String(r[1]),
              type: String(r[2]).replace(/\s*COLLATE.*$/i, ''),
              pk: Number(r[5]) > 0,
            }))
          : [],
      };
    });
  }
}
