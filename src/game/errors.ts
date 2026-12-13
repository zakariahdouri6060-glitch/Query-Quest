import type { Database } from 'sql.js';
import type { SqlEngine } from './engine';
import type { Lang } from './levels';

export interface FriendlyError {
  title: string;
  help: string;
  raw: string;
  suggestion?: string;
}

function distance(a: string, b: string): number {
  a = a.toLowerCase();
  b = b.toLowerCase();
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

function closest(word: string, pool: string[]): string | undefined {
  let best: string | undefined;
  let bestD = Infinity;
  for (const p of pool) {
    const d = distance(word, p);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return bestD <= Math.max(2, Math.floor(word.length / 3)) ? best : undefined;
}

function allColumns(db: Database, tables: string[]): string[] {
  const cols = new Set<string>();
  for (const tb of tables) {
    try {
      const r = db.exec(`PRAGMA table_info(${tb})`);
      r[0]?.values.forEach((v) => cols.add(String(v[1])));
    } catch {
      /* ignore */
    }
  }
  return [...cols];
}

function allTables(db: Database): string[] {
  const r = db.exec("SELECT name FROM sqlite_master WHERE type IN ('table','view')");
  return r.length ? r[0].values.map((v) => String(v[0])) : [];
}

const T = {
  en: {
    noColumn: (c: string) => `There is no column called "${c}"`,
    noColumnHelp: 'Check the spelling in the Tables panel. If you used an alias like e.nombre, make sure that alias exists in FROM or JOIN.',
    noTable: (c: string) => `There is no table called "${c}"`,
    noTableHelp: 'Check the table name in the Tables panel. Names must match exactly.',
    didYouMean: (s: string) => `Did you mean ${s}?`,
    syntax: (near: string) => `SQL got confused near "${near}"`,
    syntaxHelp: 'Look just before that word: a missing comma, an extra comma before FROM, a missing quote, or an empty /* placeholder */ that still needs filling in.',
    incomplete: 'Your query looks unfinished',
    incompleteHelp: 'Something is still open: a bracket ( without ), a quote \' without its partner, or an empty WHERE / ON at the end.',
    ambiguous: (c: string) => `"${c}" exists in more than one table`,
    ambiguousHelp: 'When you join tables, say which one you mean with its alias, like p.numemp or e.numemp.',
    aggregate: 'Aggregate used in the wrong place',
    aggregateHelp: 'SUM, COUNT, AVG… can\'t go in WHERE. Filter groups with HAVING after GROUP BY.',
    exists: (c: string) => `"${c}" already exists`,
    existsHelp: 'Use a different name, or CREATE OR REPLACE for views.',
    unique: 'That key is already taken',
    uniqueHelp: 'A row with the same primary key already exists. Use a new key, or REPLACE INTO to overwrite it.',
    columns: 'Wrong number of values',
    columnsHelp: 'The number of values must match the number of columns in the table (or in your column list).',
    generic: 'The database returned an error',
    genericHelp: 'Read the message below, fix the part it mentions and try again.',
  },
  es: {
    noColumn: (c: string) => `No existe ninguna columna llamada "${c}"`,
    noColumnHelp: 'Revisa cómo se escribe en el panel Tablas. Si usas un alias como e.nombre, asegúrate de que ese alias existe en el FROM o el JOIN.',
    noTable: (c: string) => `No existe ninguna tabla llamada "${c}"`,
    noTableHelp: 'Revisa el nombre de la tabla en el panel Tablas. Debe coincidir exactamente.',
    didYouMean: (s: string) => `¿Querías decir ${s}?`,
    syntax: (near: string) => `El SQL se lía cerca de "${near}"`,
    syntaxHelp: 'Mira justo antes de esa palabra: una coma que falta, una coma de más antes del FROM, una comilla sin cerrar o un /* hueco */ que aún hay que rellenar.',
    incomplete: 'Tu consulta parece incompleta',
    incompleteHelp: 'Algo sigue abierto: un paréntesis ( sin ), una comilla \' sin pareja, o un WHERE / ON vacío al final.',
    ambiguous: (c: string) => `"${c}" existe en más de una tabla`,
    ambiguousHelp: 'Al unir tablas, indica cuál quieres con su alias, como p.numemp o e.numemp.',
    aggregate: 'Función de agregado en mal sitio',
    aggregateHelp: 'SUM, COUNT, AVG… no pueden ir en el WHERE. Filtra los grupos con HAVING después del GROUP BY.',
    exists: (c: string) => `"${c}" ya existe`,
    existsHelp: 'Usa otro nombre, o CREATE OR REPLACE para las vistas.',
    unique: 'Esa clave ya está ocupada',
    uniqueHelp: 'Ya existe una fila con la misma clave primaria. Usa una clave nueva o REPLACE INTO para sobrescribirla.',
    columns: 'Número de valores incorrecto',
    columnsHelp: 'El número de valores debe coincidir con el número de columnas de la tabla (o de tu lista de columnas).',
    generic: 'La base de datos ha devuelto un error',
    genericHelp: 'Lee el mensaje de abajo, corrige la parte que menciona y vuelve a probar.',
  },
};

export function explainError(raw: string, _sql: string, _engine: SqlEngine, db: Database, tables: string[], lang: Lang): FriendlyError {
  const s = T[lang];
  let m: RegExpMatchArray | null;
  if ((m = raw.match(/no such column: ([\w.]+)/i))) {
    const col = m[1].split('.').pop()!;
    const sug = closest(col, allColumns(db, allTables(db)));
    return { title: s.noColumn(m[1]), help: s.noColumnHelp, raw, suggestion: sug && sug !== col ? s.didYouMean(sug) : undefined };
  }
  if ((m = raw.match(/no such table: ([\w.]+)/i))) {
    const sug = closest(m[1], allTables(db));
    return { title: s.noTable(m[1]), help: s.noTableHelp, raw, suggestion: sug ? s.didYouMean(sug) : undefined };
  }
  if ((m = raw.match(/near "([^"]*)": syntax error/i))) return { title: s.syntax(m[1]), help: s.syntaxHelp, raw };
  if (/incomplete input/i.test(raw)) return { title: s.incomplete, help: s.incompleteHelp, raw };
  if ((m = raw.match(/ambiguous column name: ([\w.]+)/i))) return { title: s.ambiguous(m[1]), help: s.ambiguousHelp, raw };
  if (/misuse of aggregate/i.test(raw)) return { title: s.aggregate, help: s.aggregateHelp, raw };
  if ((m = raw.match(/(?:table|view|index) (\w+) already exists/i))) return { title: s.exists(m[1]), help: s.existsHelp, raw };
  if (/UNIQUE constraint failed/i.test(raw)) return { title: s.unique, help: s.uniqueHelp, raw };
  if (/values for \d+ columns|has \d+ columns but \d+ values/i.test(raw)) return { title: s.columns, help: s.columnsHelp, raw };
  void tables;
  return { title: s.generic, help: s.genericHelp, raw };
}
