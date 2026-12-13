import { SqlEngine } from '../src/game/engine';
import { LEVELS } from '../src/game/levels';
import { judge, reference } from '../src/game/judge';

const engine = new SqlEngine();
await engine.load();
let bad = 0;
for (const lv of LEVELS) {
  const v = judge(engine, lv, lv.solution, 'en', lv.tables);
  const s = judge(engine, lv, lv.starter, 'en', lv.tables);
  const ref = reference(engine, lv);
  const rows = ref.target ? `${ref.target.rows.length} rows` : `plan: ${ref.targetPlan?.map(p => p.detail).join(' | ')}`;
  const ok = v.status === 'pass' && (lv.id === 's1' || s.status !== 'pass');
  if (!ok) bad++;
  console.log(`${ok ? 'OK ' : 'BAD'} ${lv.id.padEnd(5)} solution=${v.status}${v.reason ? '/' + v.reason.code : ''}${v.error ? ' ' + v.error.raw : ''}${v.trap ? ' TRAP ' + v.trap.code : ''} starter=${s.status}${s.reason ? '/' + s.reason.code : ''}  ${rows}`);
}
console.log(bad ? `${bad} level(s) need attention` : 'All levels pass');
if (bad) throw new Error(`${bad} level(s) failed`);
