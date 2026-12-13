import type { TrapMode } from './difficulty';
import { SqlEngine, stripComments, type Cell, type PlanStep, type Table } from './engine';
import type { Lang, Level } from './levels';
import { lintMariaDbTraps, type TrapViolation } from './mariadbLinter';
import { explainError, type FriendlyError } from './errors';

export type RowMark = 'ok' | 'extra';

export type Reason =
  | { code: 'ok'; aliasTip?: { mine: string; target: string } }
  | { code: 'cols'; mineCount: number; targetCount: number; missing: string[]; extra: string[] }
  | { code: 'rows'; mineCount: number; targetCount: number }
  | { code: 'values'; wrong: number }
  | { code: 'order' }
  | { code: 'peek' }
  | { code: 'not-explain' }
  | { code: 'explain-wrong-query' }
  | { code: 'plan-scan' }
  | { code: 'select-on-change' };

export interface Verdict {
  status: 'pass' | 'fail' | 'error' | 'trap' | 'info';
  reason?: Reason;
  mine?: Table;
  target?: Table;
  marks?: RowMark[];
  missing?: number[];
  plan?: PlanStep[];
  targetPlan?: PlanStep[];
  changes?: number;
  error?: FriendlyError;
  trap?: TrapViolation;
  ms?: number;
}

function norm(v: Cell): string {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2)));
  const n = Number(v);
  if (v.trim() !== '' && !Number.isNaN(n)) return String(Number(n.toFixed(2)));
  return v.trim().toLowerCase();
}
const key = (row: Cell[]) => row.map(norm).join('␟');

/** Text after the last top-level ORDER BY, normalised, so tied rows don't fail an equivalent sort. */
function orderClause(sql: string): string {
  const s = stripComments(sql).toLowerCase().replace(/;\s*$/, '');
  const i = s.lastIndexOf('order by');
  if (i < 0) return '';
  return s
    .slice(i + 8)
    .replace(/\blimit\b[\s\S]*$/, '')
    .replace(/\b\w+\./g, '')
    .replace(/\basc\b/g, '')
    .replace(/\s+/g, '');
}

export function compareTables(mine: Table, target: Table, ordered: boolean, mineSql = '', targetSql = '') {
  const marks: RowMark[] = [];
  const pool = new Map<string, number>();
  for (const r of target.rows) pool.set(key(r), (pool.get(key(r)) ?? 0) + 1);
  for (const r of mine.rows) {
    const k = key(r);
    const left = pool.get(k) ?? 0;
    if (left > 0) {
      pool.set(k, left - 1);
      marks.push('ok');
    } else marks.push('extra');
  }
  // Target rows nobody matched (mark the last occurrences of each leftover key).
  const missing: number[] = [];
  const remaining = new Map(pool);
  for (let i = target.rows.length - 1; i >= 0; i--) {
    const k = key(target.rows[i]);
    const left = remaining.get(k) ?? 0;
    if (left > 0) {
      missing.push(i);
      remaining.set(k, left - 1);
    }
  }
  missing.reverse();

  const lower = (c: string[]) => c.map((x) => x.toLowerCase());
  let reason: Reason;
  if (mine.columns.length !== target.columns.length) {
    const m = lower(mine.columns);
    const tg = lower(target.columns);
    reason = {
      code: 'cols',
      mineCount: mine.columns.length,
      targetCount: target.columns.length,
      missing: target.columns.filter((c) => !m.includes(c.toLowerCase())),
      extra: mine.columns.filter((c) => !tg.includes(c.toLowerCase())),
    };
  } else if (mine.rows.length !== target.rows.length) {
    reason = { code: 'rows', mineCount: mine.rows.length, targetCount: target.rows.length };
  } else if (marks.some((m) => m === 'extra')) {
    reason = { code: 'values', wrong: marks.filter((m) => m === 'extra').length };
  } else if (ordered && mine.rows.some((r, i) => key(r) !== key(target.rows[i])) && orderClause(mineSql) !== orderClause(targetSql)) {
    reason = { code: 'order' };
  } else {
    const diffIdx = mine.columns.findIndex((c, i) => c.toLowerCase() !== target.columns[i].toLowerCase());
    reason = diffIdx >= 0 ? { code: 'ok', aliasTip: { mine: mine.columns[diffIdx], target: target.columns[diffIdx] } } : { code: 'ok' };
  }
  return { reason, marks, missing };
}

/** Cache of reference results per level (they never change for a level). */
const refCache = new Map<string, { target?: Table; targetPlan?: PlanStep[] }>();

export function reference(engine: SqlEngine, level: Level) {
  const hit = refCache.get(level.id);
  if (hit) return hit;
  const db = engine.fresh(level.setup);
  try {
    let out: { target?: Table; targetPlan?: PlanStep[] } = {};
    const c = level.check;
    if (c.type === 'rows') out = { target: engine.queryOn(db, level.solution) };
    else if (c.type === 'state') {
      engine.run(level.solution, db);
      out = { target: engine.queryOn(db, c.verify) };
    } else if (c.type === 'plan') {
      engine.run(level.solution, db);
      out = { targetPlan: engine.planFor(db, c.query) };
    } else out = { targetPlan: engine.run(level.solution, db).plan };
    refCache.set(level.id, out);
    return out;
  } finally {
    db.close();
  }
}

/**
 * trapMode (difficulty): 'on' = only serious traps stop the query (default),
 * 'warn' = no trap stops the query, it is shown as a warning, 'fatal' = every trap stops it.
 */
export function judge(engine: SqlEngine, level: Level, sql: string, lang: Lang, tableNames: string[], opts: { trapMode?: TrapMode } = {}): Verdict {
  const trapMode = opts.trapMode ?? 'on';
  const trap = lintMariaDbTraps(sql, { ...level.linter, lang });
  if (trap && (trapMode === 'fatal' || (trapMode === 'on' && trap.deductHp))) return { status: 'trap', trap };

  const ref = reference(engine, level);
  const db = engine.fresh(level.setup);
  try {
    const kind = SqlEngine.kindOf(sql);
    let out;
    try {
      out = engine.run(sql, db);
    } catch (e) {
      return { status: 'error', error: explainError(String((e as Error).message ?? e), sql, engine, db, tableNames, lang) };
    }
    const c = level.check;
    const base = { ms: out.ms, plan: out.plan, changes: out.changes, targetPlan: ref.targetPlan, trap: trap ?? undefined };

    if (c.type === 'rows') {
      if (kind === 'EXPLAIN') return { ...base, status: 'info', reason: { code: 'peek' }, mine: out.result, target: ref.target };
      const cmp = compareTables(out.result, ref.target!, c.ordered, sql, level.solution);
      return { ...base, status: cmp.reason.code === 'ok' ? 'pass' : 'fail', reason: cmp.reason, mine: out.result, target: ref.target, marks: cmp.marks, missing: cmp.missing };
    }

    if (c.type === 'state') {
      if (kind !== 'CHANGE') return { ...base, status: 'info', reason: { code: 'select-on-change' }, mine: out.result, target: ref.target };
      const after = engine.queryOn(db, c.verify);
      const cmp = compareTables(after, ref.target!, true, c.verify, c.verify);
      return { ...base, status: cmp.reason.code === 'ok' ? 'pass' : 'fail', reason: cmp.reason, mine: after, target: ref.target, marks: cmp.marks, missing: cmp.missing };
    }

    if (c.type === 'plan') {
      if (kind !== 'CHANGE') return { ...base, status: 'info', reason: { code: 'select-on-change' }, mine: out.result, plan: out.plan };
      const plan = engine.planFor(db, c.query);
      const text = plan.map((p) => p.detail).join(' | ');
      const ok = c.mustInclude.every((m) => text.includes(m));
      return { ...base, plan, status: ok ? 'pass' : 'fail', reason: ok ? { code: 'ok' } : { code: 'plan-scan' } };
    }

    // explain
    if (kind !== 'EXPLAIN') return { ...base, status: 'info', reason: { code: 'not-explain' }, mine: out.result, plan: [] };
    if (!c.queryMust.every((r) => r.test(sql))) return { ...base, status: 'fail', reason: { code: 'explain-wrong-query' } };
    const text = out.plan.map((p) => p.detail).join(' | ');
    const ok = c.mustInclude.every((m) => text.includes(m));
    return { ...base, status: ok ? 'pass' : 'fail', reason: ok ? { code: 'ok' } : { code: 'plan-scan' } };
  } finally {
    db.close();
  }
}
