export type TrapCode =
  | 'ONLY_FULL_GROUP_BY'
  | 'LEFT_JOIN_RIGHT_WHERE'
  | 'WHERE_AGGREGATE_OR_ALIAS'
  | 'COMPOSITE_INDEX_PREFIX'
  | 'COUTA_TYPO'
  | 'READ_ONLY_VIOLATION';

export interface TrapViolation {
  code: TrapCode;
  title: string;
  explanation: string;
  deductHp: boolean;
}

export type Lang = 'en' | 'es' | 'ar';

export interface LinterOptions {
  allowDml?: boolean;
  allowDdl?: boolean;
  checkLeftJoinWhereTrap?: boolean;
  lang?: Lang;
  expectedIndexRule?: {
    table: string;
    leadingColumns: string[];
    requiredColumns: string[];
  };
}

export interface QueryResultTable {
  columns: string[];
  rows: (string | number | null)[][];
}

const AGGREGATE_FN_REGEX = /\b(COUNT|AVG|SUM|MAX|MIN|GROUP_CONCAT)\s*\(/i;

function stripCommentsAndStrings(sql: string): {
  masked: string;
  normalized: string;
} {
  let out = '';
  let i = 0;
  while (i < sql.length) {
    if (sql[i] === '-' && sql[i + 1] === '-') {
      while (i < sql.length && sql[i] !== '\n') i++;
      out += ' ';
      continue;
    }
    if (sql[i] === '/' && sql[i + 1] === '*') {
      i += 2;
      while (i < sql.length && !(sql[i] === '*' && sql[i + 1] === '/')) i++;
      i += 2;
      out += ' ';
      continue;
    }
    if (sql[i] === '\'' || sql[i] === '"') {
      const quote = sql[i];
      out += quote;
      i++;
      while (i < sql.length) {
        if (sql[i] === '\\' && i + 1 < sql.length) {
          out += '  ';
          i += 2;
          continue;
        }
        if (sql[i] === quote) {
          if (sql[i + 1] === quote) {
            out += '  ';
            i += 2;
            continue;
          }
          out += quote;
          i++;
          break;
        }
        out += ' ';
        i++;
      }
      continue;
    }
    out += sql[i];
    i++;
  }
  return {
    masked: out,
    normalized: out.replace(/\s+/g, ' ').trim(),
  };
}

function splitTopLevelComma(segment: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (let i = 0; i < segment.length; i++) {
    const ch = segment[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function findTopLevelKeywordIndices(masked: string): Map<string, number> {
  const keywords = ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT'];
  const result = new Map<string, number>();
  let depth = 0;

  for (let i = 0; i < masked.length; i++) {
    if (masked[i] === '(') {
      depth++;
      continue;
    }
    if (masked[i] === ')') {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (depth !== 0) continue;
    if (i > 0 && /[A-Za-z0-9_]/.test(masked[i - 1])) continue;

    const slice = masked.slice(i).toUpperCase();
    for (const kw of keywords) {
      if (slice.startsWith(kw)) {
        const afterChar = masked[i + kw.length];
        if (!afterChar || !/[A-Za-z0-9_]/.test(afterChar)) {
          if (!result.has(kw)) {
            result.set(kw, i);
          }
        }
      }
    }
  }
  return result;
}

function extractTopLevelClauses(rawSql: string, masked: string) {
  const indices = findTopLevelKeywordIndices(masked);
  const ordered = Array.from(indices.entries()).sort((a, b) => a[1] - b[1]);

  const clauses: Record<string, string> = {};
  const maskedClauses: Record<string, string> = {};
  for (let idx = 0; idx < ordered.length; idx++) {
    const [kw, start] = ordered[idx];
    const nextStart = idx + 1 < ordered.length ? ordered[idx + 1][1] : rawSql.length;
    const bodyStart = start + kw.length;
    clauses[kw] = rawSql.slice(bodyStart, nextStart).replace(/;\s*$/, '').trim();
    maskedClauses[kw] = masked.slice(bodyStart, nextStart).replace(/;\s*$/, '').trim();
  }
  return { clauses, maskedClauses };
}

function extractSelectAliasAndExpr(item: string): { expr: string; alias: string | null } {
  item = item.replace(/^\s*(DISTINCT|ALL)\s+/i, '');
  let depth = 0;
  let lastSpace = -1;
  for (let i = 0; i < item.length; i++) {
    if (item[i] === '(') depth++;
    else if (item[i] === ')') depth = Math.max(0, depth - 1);
    else if (/\s/.test(item[i]) && depth === 0) lastSpace = i;
  }

  const asMatch = item.match(/^([\s\S]+?)\s+AS\s+([A-Za-z_][A-Za-z0-9_]*|`[^`]+`)$/i);
  if (asMatch) {
    return {
      expr: asMatch[1].trim(),
      alias: asMatch[2].replace(/`/g, '').trim(),
    };
  }

  if (lastSpace > 0) {
    const head = item.slice(0, lastSpace).trim();
    const tail = item.slice(lastSpace).trim();
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(tail) && !/^(END|NULL|TRUE|FALSE|ASC|DESC)$/i.test(tail)) {
      return { expr: head, alias: tail };
    }
  }

  return { expr: item.trim(), alias: null };
}

function normalizeColumnRef(token: string): string {
  return token.replace(/`/g, '').trim().toLowerCase();
}

function extractColumnIdentifiers(expr: string): string[] {
  const cleaned = expr
    .replace(/'[^']*'/g, ' ')
    .replace(/"[^"]*"/g, ' ')
    .replace(/\b[A-Za-z_][A-Za-z0-9_]*\s*\(/g, '(');

  const matches = cleaned.match(/\b(?:[A-Za-z_][A-Za-z0-9_]*\.)?[A-Za-z_][A-Za-z0-9_]*\b/g) || [];
  const sqlKeywords = new Set([
    'distinct', 'case', 'when', 'then', 'else', 'end', 'and', 'or', 'not',
    'null', 'is', 'in', 'as', 'true', 'false', 'like', 'between', 'cast',
  ]);
  return matches
    .filter((m) => !sqlKeywords.has(m.toLowerCase()) && !/^\d+$/.test(m))
    .map(normalizeColumnRef);
}

/**
 * Enforces MariaDB-strict SQL traps:
 * 0. `cuota` vs `couta` exam spelling check
 * 1. ONLY_FULL_GROUP_BY trap
 * 2. LEFT JOIN right-table WHERE trap
 * 3. WHERE aggregate / SELECT alias trap
 * 4. Composite Index Left-Prefix Rule (Act 5)
 */
export function lintMariaDbTraps(sql: string, options: LinterOptions = {}): TrapViolation | null {
  const trimmed = sql.trim();
  if (!trimmed) return null;
  const lang: Lang = options.lang ?? 'en';

  const { masked, normalized } = stripCommentsAndStrings(trimmed);

  // Helpful non-lethal exam warning if player types `cuota` instead of `couta`
  if (/\bcuota\b/i.test(masked)) {
    const msgs: Record<Lang, { title: string; explanation: string }> = {
      en: {
        title: 'Exam spelling trap: "cuota" -> "couta"',
        explanation:
          'Watch out! In the official aulaclic exam dump, the column in `empleados` is misspelled `couta` (not `cuota`). Update `cuota` to `couta` so your query runs!',
      },
      es: {
        title: 'Trampa de examen: "cuota" -> "couta"',
        explanation:
          '¡Ojo! En la base oficial `aulaclic` del examen, la columna en `empleados` está escrita `couta` (no `cuota`). Cambia `cuota` por `couta` para que compile.',
      },
      ar: {
        title: 'تنبيه إملائي من الامتحان: "cuota" ← "couta"',
        explanation:
          'انتبه! في قاعدة بيانات الامتحان `aulaclic`، العمود في جدول `empleados` مكتوب `couta` وليس `cuota`. استبدله بـ `couta` لكي ينجح الاستعلام.',
      },
    };
    return {
      code: 'COUTA_TYPO',
      ...msgs[lang],
      deductHp: false,
    };
  }

  // Strip EXPLAIN prefix for SELECT trap inspection if present
  const cleanTrimmed = trimmed.replace(/^EXPLAIN\s+/i, '').trim();
  const cleanMasked = masked.replace(/^EXPLAIN\s+/i, '').trim();
  const cleanNormalized = normalized.replace(/^EXPLAIN\s+/i, '').trim();

  // Check DML / DDL permission
  const isDml = /^\s*(INSERT|UPDATE|DELETE|REPLACE)\b/i.test(cleanNormalized);
  const isDdl = /^\s*(CREATE|ALTER|DROP)\b/i.test(cleanNormalized);

  if (isDml && !options.allowDml) {
    const msgs: Record<Lang, { title: string; explanation: string }> = {
      en: {
        title: 'This level is read-only',
        explanation: 'This level only reads data. Write a SELECT (or EXPLAIN) query instead of INSERT, UPDATE or DELETE.',
      },
      es: {
        title: 'Nivel de solo lectura',
        explanation: 'Este nivel solo lee datos. Escribe un SELECT (o EXPLAIN) en lugar de comandos DML.',
      },
      ar: {
        title: 'ختم القراءة فقط',
        explanation: 'هذا الاختبار يمنع تعديل الجداول. أرسل استعلام SELECT (أو EXPLAIN) بدلاً من أوامر DML.',
      },
    };
    return { code: 'READ_ONLY_VIOLATION', ...msgs[lang], deductHp: true };
  }

  if (isDdl && !options.allowDdl && !options.allowDml) {
    const msgs: Record<Lang, { title: string; explanation: string }> = {
      en: {
        title: 'Table changes are locked here',
        explanation: 'DDL commands (CREATE/ALTER/DROP) are locked until a later island.',
      },
      es: {
        title: 'Cambios de tabla bloqueados',
        explanation: 'Los comandos DDL (CREATE/ALTER/DROP) están bloqueados hasta los actos DML y de Índices.',
      },
      ar: {
        title: 'المخطط مغلق حالياً',
        explanation: 'أوامر DDL مثل CREATE/ALTER/DROP مقفلة حتى مراحل التعديل والفهارس المتقدمة.',
      },
    };
    return { code: 'READ_ONLY_VIOLATION', ...msgs[lang], deductHp: true };
  }

  if (/^\s*(TRUNCATE|ATTACH|PRAGMA)\b/i.test(cleanNormalized)) {
    const msgs: Record<Lang, { title: string; explanation: string }> = {
      en: {
        title: 'Command not allowed',
        explanation: 'System pragmas and table truncation are turned off in this game.',
      },
      es: {
        title: 'Comando no permitido',
        explanation: 'Los pragmas de sistema y TRUNCATE están desactivados en este juego.',
      },
      ar: {
        title: 'تعويذة محظورة',
        explanation: 'أوامر النظام TRUNCATE و PRAGMA محظورة بحكم المخطوطة السيادية.',
      },
    };
    return { code: 'READ_ONLY_VIOLATION', ...msgs[lang], deductHp: true };
  }

  // TRAP 4: Composite Index Left-Prefix Rule
  if (options.expectedIndexRule && /^\s*CREATE\s+(?:UNIQUE\s+)?INDEX\b/i.test(cleanNormalized)) {
    const idxMatch = cleanMasked.match(
      /CREATE\s+(?:UNIQUE\s+)?INDEX\s+[A-Za-z_][A-Za-z0-9_]*\s+ON\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]+)\)/i
    );
    if (idxMatch) {
      const targetTable = idxMatch[1].toLowerCase();
      const idxCols = idxMatch[2].split(',').map((c) => c.trim().toLowerCase());
      const { table, leadingColumns, requiredColumns } = options.expectedIndexRule;

      if (targetTable !== table.toLowerCase()) {
        const msgs: Record<Lang, { title: string; explanation: string }> = {
          en: {
            title: 'Exam trap: Wrong index table',
            explanation: `Your index targets '${idxMatch[1]}', but this bottleneck requires indexing '${table}'.`,
          },
          es: {
            title: 'Trampa de examen: Tabla de índice incorrecta',
            explanation: `Tu índice apunta a '${idxMatch[1]}', pero este cuello de botella requiere indexar '${table}'.`,
          },
          ar: {
            title: 'محنة: جدول الفهرس خاطئ',
            explanation: `يستهدف فهرسك جدول '${idxMatch[1]}', بينما يتطلب الاختبار فهرسة '${table}'.`,
          },
        };
        return { code: 'COMPOSITE_INDEX_PREFIX', ...msgs[lang], deductHp: true };
      }

      for (let i = 0; i < leadingColumns.length; i++) {
        if (idxCols[i] !== leadingColumns[i].toLowerCase()) {
          const leadList = leadingColumns.join(', ');
          const reqList = requiredColumns.join(', ');
          const msgs: Record<Lang, { title: string; explanation: string }> = {
            en: {
              title: 'Exam trap: Left-prefix rule broken',
              explanation: `MariaDB B-Tree indexes obey the Left-Prefix Rule! Filter columns (${leadList}) must lead the index in order before covering columns (${reqList}).`,
            },
            es: {
              title: 'Trampa de examen: No se cumple la regla del prefijo izquierdo',
              explanation: `Los índices B-Tree obedecen el prefijo izquierdo. Las columnas de filtro (${leadList}) deben ir primero en orden antes de las cubrientes (${reqList}).`,
            },
            ar: {
              title: 'محنة: مخالفة قاعدة البادئة اليسرى',
              explanation: `فهارس B-Tree تتبع قاعدة البادئة اليسرى! يجب أن تتصدر أعمدة التصفية (${leadList}) الترتيب قبل الأعمدة المغطية (${reqList}).`,
            },
          };
          return { code: 'COMPOSITE_INDEX_PREFIX', ...msgs[lang], deductHp: true };
        }
      }

      for (const reqCol of requiredColumns) {
        if (!idxCols.includes(reqCol.toLowerCase())) {
          const leadList = leadingColumns.join(', ');
          const msgs: Record<Lang, { title: string; explanation: string }> = {
            en: {
              title: 'Exam trap: Not a covering index',
              explanation: `To eliminate table lookups (Using index), include '${reqCol}' in the composite index alongside (${leadList}).`,
            },
            es: {
              title: 'Trampa de examen: El índice no es de cobertura',
              explanation: `Para lograr Using index sin acceder a la tabla, incluye '${reqCol}' en el índice compuesto junto con (${leadList}).`,
            },
            ar: {
              title: 'محنة: الفهرس ليس مغطياً',
              explanation: `لتحقيق Using index وتفادي قراءة الجدول، أضف العمود '${reqCol}' إلى الفهرس المركب بعد (${leadList}).`,
            },
          };
          return { code: 'COMPOSITE_INDEX_PREFIX', ...msgs[lang], deductHp: true };
        }
      }
    }
  }

  // Only run SELECT-clause traps on SELECT statements (or CREATE VIEW ... AS SELECT)
  if (!/\bSELECT\b/i.test(cleanMasked)) {
    return null;
  }

  const selectOffset = cleanMasked.search(/\bSELECT\b/i);
  const subTrimmed = cleanTrimmed.slice(selectOffset);
  const subMasked = cleanMasked.slice(selectOffset);

  const { clauses, maskedClauses } = extractTopLevelClauses(subTrimmed, subMasked);
  const selectClause = clauses['SELECT'] || '';
  const selectMasked = maskedClauses['SELECT'] || '';
  const fromMasked = maskedClauses['FROM'] || '';
  const whereClause = clauses['WHERE'] || '';
  const whereMasked = maskedClauses['WHERE'] || '';
  const groupByClause = clauses['GROUP BY'] || '';

  const selectItems = selectClause ? splitTopLevelComma(selectClause) : [];
  const selectMaskedItems = selectMasked ? splitTopLevelComma(selectMasked) : [];

  const selectAliases = new Set<string>();
  const selectAliasRawMap = new Map<string, string>();
  for (const item of selectItems) {
    const { expr, alias } = extractSelectAliasAndExpr(item);
    if (alias) {
      selectAliases.add(alias.toLowerCase());
      selectAliasRawMap.set(alias.toLowerCase(), expr);
    }
  }

  // TRAP 3: WHERE Clause Aggregate or SELECT Alias Trap
  if (whereMasked) {
    let depth = 0;
    let topLevelWhere = '';
    let topWhereWithFnParens = '';
    for (let i = 0; i < whereMasked.length; i++) {
      const ch = whereMasked[i];
      if (ch === '(') {
        if (depth === 0) topWhereWithFnParens += '(';
        depth++;
      } else if (ch === ')') {
        depth = Math.max(0, depth - 1);
        if (depth === 0) topWhereWithFnParens += ')';
      } else if (depth === 0) {
        topLevelWhere += ch;
        topWhereWithFnParens += ch;
      }
    }

    if (AGGREGATE_FN_REGEX.test(topWhereWithFnParens)) {
      const msgs: Record<Lang, { title: string; explanation: string }> = {
        en: {
          title: 'Exam trap: Aggregate inside WHERE',
          explanation:
            'MariaDB rejected an aggregate function inside WHERE! SQL evaluates WHERE row-by-row BEFORE GROUP BY creates groups. Move aggregate filters into HAVING.',
        },
        es: {
          title: 'Trampa de examen: Agregado dentro del WHERE',
          explanation:
            '¡MariaDB rechaza funciones de agregado dentro de WHERE! SQL evalúa WHERE fila a fila ANTES de GROUP BY. Mueve esa condición a HAVING.',
        },
        ar: {
          title: 'محنة: دالة تجميع داخل WHERE',
          explanation:
            'رفض MariaDB دالة التجميع داخل WHERE! يقيّم المحرك WHERE صفاً بصف قبل التجميع GROUP BY. انقل هذا الشرط إلى HAVING.',
        },
      };
      return { code: 'WHERE_AGGREGATE_OR_ALIAS', ...msgs[lang], deductHp: true };
    }

    for (const alias of selectAliases) {
      const aliasRegex = new RegExp(`(?<!\\.)\\b${alias}\\b(?!\\.)`, 'i');
      const rawExpr = selectAliasRawMap.get(alias) || '';
      const isIdentityAlias =
        normalizeColumnRef(rawExpr) === alias ||
        normalizeColumnRef(rawExpr).endsWith(`.${alias}`);
      if (!isIdentityAlias && aliasRegex.test(topLevelWhere)) {
        const msgs: Record<Lang, { title: string; explanation: string }> = {
          en: {
            title: 'Exam trap: Alias used in WHERE',
            explanation: `Unknown column '${alias}' in 'where clause'! SELECT aliases are bound AFTER WHERE executes. Repeat the expression or move the filter to HAVING.`,
          },
          es: {
            title: 'Trampa de examen: Alias usado en el WHERE',
            explanation: `¡Columna '${alias}' desconocida en WHERE! Los alias del SELECT se crean DESPUÉS de evaluar WHERE. Repite la expresión o pásala a HAVING.`,
          },
          ar: {
            title: 'محنة: اسم مستعار داخل WHERE',
            explanation: `العمود '${alias}' غير معروف داخل WHERE! الأسماء المستعارة في SELECT لا تُبنى إلا بعد تنفيذ WHERE. كرر التعبير أو انقله إلى HAVING.`,
          },
        };
        return { code: 'WHERE_AGGREGATE_OR_ALIAS', ...msgs[lang], deductHp: true };
      }
    }
  }

  // TRAP 1: ONLY_FULL_GROUP_BY Trap
  if (selectItems.length > 0) {
    const hasAggregateInSelect = selectMaskedItems.some((item) => AGGREGATE_FN_REGEX.test(item));
    const hasGroupBy = Boolean(groupByClause);

    if (hasGroupBy || hasAggregateInSelect) {
      const groupByColumns = groupByClause
        ? splitTopLevelComma(groupByClause).map(normalizeColumnRef)
        : [];
      const groupByUnqualified = new Set(
        groupByColumns.map((c) => (c.includes('.') ? c.split('.').pop()! : c))
      );
      const groupByFull = new Set(groupByColumns);

      const tablesGroupedById = new Set<string>();
      for (const gb of groupByColumns) {
        if (gb === 'id' || gb === 'numemp' || gb === 'numclie' || gb === 'oficinas') {
          tablesGroupedById.add('');
        } else if (/\.(id|numemp|numclie|oficinas)$/.test(gb)) {
          tablesGroupedById.add(gb.split('.')[0]);
        }
      }

      for (let i = 0; i < selectItems.length; i++) {
        const rawItem = selectItems[i];
        const maskedItem = selectMaskedItems[i] || rawItem;
        const { expr } = extractSelectAliasAndExpr(rawItem);
        const { expr: maskedExpr } = extractSelectAliasAndExpr(maskedItem);

        if (/^([A-Za-z_][A-Za-z0-9_]*\.)?\*$/.test(expr.trim())) {
          const msgs: Record<Lang, { title: string; explanation: string }> = {
            en: {
              title: 'Exam trap: ONLY_FULL_GROUP_BY rule',
              explanation:
                'MariaDB strict mode forbids selecting * alongside GROUP BY or aggregates. Explicitly list grouped columns and aggregate functions.',
            },
            es: {
              title: 'Trampa de examen: Regla ONLY_FULL_GROUP_BY',
              explanation:
                'El modo estricto de MariaDB prohíbe SELECT * junto a GROUP BY o agregados. Lista explícitamente las columnas agrupadas.',
            },
            ar: {
              title: 'محنة: مخالفة ONLY_FULL_GROUP_BY',
              explanation:
                'يمنع الوضع الصارم في MariaDB اختيار * مع GROUP BY أو دوال التجميع. حدد الأعمدة المجمّعة صراحة.',
            },
          };
          return { code: 'ONLY_FULL_GROUP_BY', ...msgs[lang], deductHp: true };
        }

        if (AGGREGATE_FN_REGEX.test(maskedExpr)) {
          continue;
        }

        const refs = extractColumnIdentifiers(expr);
        for (const ref of refs) {
          const shortName = ref.includes('.') ? ref.split('.').pop()! : ref;
          const qualifier = ref.includes('.') ? ref.split('.')[0] : '';

          const inGroupBy =
            groupByFull.has(ref) ||
            groupByUnqualified.has(shortName) ||
            tablesGroupedById.has(qualifier);

          if (!inGroupBy) {
            const msgs: Record<Lang, { title: string; explanation: string }> = {
              en: {
                title: 'Exam trap: ONLY_FULL_GROUP_BY rule',
                explanation: `SQLite picks an arbitrary value, but MariaDB rejects '${ref}' in SELECT because it is neither aggregated nor listed in GROUP BY!`,
              },
              es: {
                title: 'Trampa de examen: Regla ONLY_FULL_GROUP_BY',
                explanation: `MariaDB rechaza '${ref}' en el SELECT porque no está dentro de una función de agregado ni en el GROUP BY.`,
              },
              ar: {
                title: 'محنة: مخالفة ONLY_FULL_GROUP_BY',
                explanation: `يرفض MariaDB العمود '${ref}' في SELECT لأنه غير مجمّع بدالة إحصائية وغير مدرج في GROUP BY!`,
              },
            };
            return { code: 'ONLY_FULL_GROUP_BY', ...msgs[lang], deductHp: true };
          }
        }
      }
    }
  }

  // TRAP 2: LEFT JOIN Right-Table WHERE Trap
  if (options.checkLeftJoinWhereTrap && /\bLEFT\s+(?:OUTER\s+)?JOIN\b/i.test(fromMasked) && whereMasked) {
    const leftJoinMatches = Array.from(
      fromMasked.matchAll(/\bLEFT\s+(?:OUTER\s+)?JOIN\s+([A-Za-z_][A-Za-z0-9_]*)(?:\s+(?:AS\s+)?([A-Za-z_][A-Za-z0-9_]*))?/gi)
    );
    const rightIdentifiers = new Set<string>();
    for (const m of leftJoinMatches) {
      if (m[1]) rightIdentifiers.add(m[1].toLowerCase());
      if (m[2] && !/^(ON|USING)$/i.test(m[2])) rightIdentifiers.add(m[2].toLowerCase());
    }

    const whereWithoutIsNull = whereClause.replace(
      /\b(?:[A-Za-z_][A-Za-z0-9_]*\.)?[A-Za-z_][A-Za-z0-9_]*\s+IS\s+NULL\b/gi,
      ''
    );
    const filtersRightColumn =
      /\b(?:estado|plan|fecha_inicio|fecha_fin|id_app|id_empresa)\s*(=|<>|!=|IN|LIKE)\b/i.test(whereWithoutIsNull) ||
      Array.from(rightIdentifiers).some((id) =>
        new RegExp(`\\b${id}\\.[A-Za-z_][A-Za-z0-9_]*\\s*(=|<>|!=|IN|LIKE|>|<)`, 'i').test(whereWithoutIsNull)
      );

    if (filtersRightColumn) {
      const msgs: Record<Lang, { title: string; explanation: string }> = {
        en: {
          title: 'Exam trap: Your LEFT JOIN became an INNER JOIN',
          explanation:
            "Filtering the right table inside WHERE discards NULL-padded rows and turns LEFT JOIN into INNER JOIN! Move that condition (e.g., s.estado = 'ACTIVA') into the ON clause.",
        },
        es: {
          title: 'Trampa de examen: Tu LEFT JOIN se ha convertido en INNER JOIN',
          explanation:
            "Filtrar la tabla derecha dentro del WHERE descarta las filas con NULL y anula el LEFT JOIN. Mueve esa condición (ej. s.estado = 'ACTIVA') a la cláusula ON.",
        },
        ar: {
          title: 'محنة: تحوّل LEFT JOIN إلى INNER JOIN',
          explanation:
            "تصفية الجدول الأيمن داخل WHERE تطرد صفوف NULL وتُبطل LEFT JOIN! انقل هذا الشرط (مثل s.estado = 'ACTIVA') إلى جملة ON.",
        },
      };
      return { code: 'LEFT_JOIN_RIGHT_WHERE', ...msgs[lang], deductHp: true };
    }
  }

  return null;
}

function normalizeCellValue(val: string | number | null): string {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') {
    if (Number.isInteger(val)) return String(val);
    return Number(val.toFixed(2)).toString();
  }
  const num = Number(val);
  if (val.trim() !== '' && !Number.isNaN(num)) {
    return Number(num.toFixed(2)).toString();
  }
  return val.trim().toLowerCase();
}

export function resultsMatch(
  actual: QueryResultTable,
  expected: QueryResultTable,
  orderMatters = true
): { match: boolean; reason?: string } {
  if (actual.columns.length !== expected.columns.length) {
    return {
      match: false,
      reason: `Expected ${expected.columns.length} column(s) (${expected.columns.join(', ')}), got ${actual.columns.length}.`,
    };
  }
  if (actual.rows.length !== expected.rows.length) {
    return {
      match: false,
      reason: `Expected ${expected.rows.length} row(s), got ${actual.rows.length}.`,
    };
  }

  const serializeRow = (row: (string | number | null)[]) =>
    row.map(normalizeCellValue).join('|');

  if (orderMatters) {
    for (let i = 0; i < expected.rows.length; i++) {
      if (serializeRow(actual.rows[i]) !== serializeRow(expected.rows[i])) {
        return {
          match: false,
          reason: `Row ${i + 1} values or sort order do not match the Sovereign target.`,
        };
      }
    }
    return { match: true };
  }

  const actualSorted = actual.rows.map(serializeRow).sort();
  const expectedSorted = expected.rows.map(serializeRow).sort();
  for (let i = 0; i < expectedSorted.length; i++) {
    if (actualSorted[i] !== expectedSorted[i]) {
      return {
        match: false,
        reason: 'Returned rows do not match the expected dataset.',
      };
    }
  }
  return { match: true };
}
