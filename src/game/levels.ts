import type { LinterOptions } from './mariadbLinter';

export type Lang = 'en' | 'es';
export interface L {
  en: string;
  es: string;
}
const t = (en: string, es: string): L => ({ en, es });

export type Check =
  /** Your SELECT result must match the solution's result. */
  | { type: 'rows'; ordered: boolean }
  /** After your change, `verify` must return the same as after the solution. */
  | { type: 'state'; verify: string }
  /** After your change, the query plan for `query` must contain every `mustInclude`. */
  | { type: 'plan'; query: string; mustInclude: string[] }
  /** Your statement must be an EXPLAIN whose plan contains every `mustInclude`. */
  | { type: 'explain'; mustInclude: string[]; queryMust: RegExp[] };

export interface Level {
  id: string;
  island: number;
  db: 'aulaclic' | 'EMPRESA1';
  tables: string[];
  title: L;
  concept: L;
  goal: L;
  lesson: { text: L; example: string; tip?: L };
  starter: string;
  solution: string;
  setup?: string;
  check: Check;
  hints: [L, L];
  /** Text used instead when the editor starts empty (Normal/Hard), for levels whose task leans on the starter. */
  blank?: { goal?: L; hints?: [L, L] };
  linter?: LinterOptions;
  win: L;
}

export interface Island {
  id: number;
  name: L;
  blurb: L;
  color: string;
  emoji: string;
}

export const ISLANDS: Island[] = [
  { id: 0, name: t('Starter Beach', 'Playa de Inicio'), blurb: t('Your first queries: SELECT, WHERE, ORDER BY', 'Tus primeras consultas: SELECT, WHERE, ORDER BY'), color: '#FFC93C', emoji: '🏖️' },
  { id: 1, name: t('Filter Isles', 'Islas del Filtro'), blurb: t('Calculations, LIMIT, dates, NULL, IN and LIKE', 'Cálculos, LIMIT, fechas, NULL, IN y LIKE'), color: '#1FB5A8', emoji: '🔎' },
  { id: 2, name: t('Join Jungle', 'Selva de los JOIN'), blurb: t('Linking tables, self-joins, GROUP BY and HAVING', 'Unir tablas, auto-joins, GROUP BY y HAVING'), color: '#58C46B', emoji: '🌴' },
  { id: 3, name: t('Change Volcano', 'Volcán del Cambio'), blurb: t('Backups, INSERT, UPDATE, DELETE and REPLACE', 'Copias, INSERT, UPDATE, DELETE y REPLACE'), color: '#FF6B5B', emoji: '🌋' },
  { id: 4, name: t('Subquery Caves', 'Cuevas de Subconsultas'), blurb: t('Queries inside queries: IN, ANY, ALL, EXISTS', 'Consultas dentro de consultas: IN, ANY, ALL, EXISTS'), color: '#8E7CF0', emoji: '🕳️' },
  { id: 5, name: t('Index Summit', 'Cumbre de los Índices'), blurb: t('Views, indexes and EXPLAIN', 'Vistas, índices y EXPLAIN'), color: '#3A7BD5', emoji: '🏔️' },
];

const A = 'aulaclic' as const;
const E = 'EMPRESA1' as const;

export const LEVELS: Level[] = [
  // ───────────── Island 0 · Starter Beach ─────────────
  {
    id: 's1', island: 0, db: A, tables: ['oficinas'],
    title: t('Hello, data!', '¡Hola, datos!'),
    concept: t('SELECT *', 'SELECT *'),
    goal: t('The query is already written for you. Press **Run** to see every office in the company.', 'La consulta ya está escrita. Pulsa **Ejecutar** para ver todas las oficinas de la empresa.'),
    lesson: {
      text: t('`SELECT` asks the database for data. `*` means "all columns" and `FROM` says which table to read.', '`SELECT` pide datos a la base de datos. `*` significa "todas las columnas" y `FROM` indica qué tabla leer.'),
      example: 'SELECT * FROM clientes;',
    },
    starter: 'SELECT * FROM oficinas;',
    solution: 'SELECT * FROM oficinas;',
    check: { type: 'rows', ordered: false },
    hints: [t('Just press the green Run button (or Ctrl+Enter).', 'Solo pulsa el botón verde Ejecutar (o Ctrl+Enter).'), t('Nothing to change: the query is already correct.', 'No hay que cambiar nada: la consulta ya es correcta.')],
    blank: {
      goal: t('Write a query that shows **every column** of every office (table `oficinas`), then press **Run**.', 'Escribe una consulta que muestre **todas las columnas** de todas las oficinas (tabla `oficinas`) y pulsa **Ejecutar**.'),
      hints: [t('Start with SELECT, then * for all columns.', 'Empieza con SELECT y luego * para todas las columnas.'), t('SELECT * FROM oficinas;', 'SELECT * FROM oficinas;')],
    },
    win: t('You ran your first query! Each row is one office, each column is one fact about it.', '¡Has ejecutado tu primera consulta! Cada fila es una oficina y cada columna, un dato de ella.'),
  },
  {
    id: 's2', island: 0, db: A, tables: ['empleados'],
    title: t('Pick your columns', 'Elige tus columnas'),
    concept: t('Choosing columns', 'Elegir columnas'),
    goal: t('Show only the `nombre` and `edad` of every employee.', 'Muestra solo el `nombre` y la `edad` de cada empleado.'),
    lesson: {
      text: t('Instead of `*`, list the columns you want, separated by commas. They appear in the order you write them.', 'En lugar de `*`, escribe las columnas que quieres separadas por comas. Aparecen en el orden en que las escribes.'),
      example: 'SELECT ciudad, region FROM oficinas;',
      tip: t('Click a column name in the Tables panel to drop it into your query.', 'Haz clic en una columna del panel Tablas para insertarla en tu consulta.'),
    },
    starter: 'SELECT \nFROM empleados;',
    solution: 'SELECT nombre, edad FROM empleados;',
    check: { type: 'rows', ordered: false },
    hints: [t('Write the two column names after SELECT.', 'Escribe los dos nombres de columna después de SELECT.'), t('SELECT nombre, edad ...', 'SELECT nombre, edad ...')],
    win: t('Picking only the columns you need keeps results clean and easy to read.', 'Elegir solo las columnas necesarias deja los resultados limpios y fáciles de leer.'),
  },
  {
    id: 's3', island: 0, db: A, tables: ['empleados'],
    title: t('Top sellers', 'Los mejores vendedores'),
    concept: t('WHERE', 'WHERE'),
    goal: t('Show the `nombre` and `ventas` of employees whose `ventas` are greater than 300000.', 'Muestra el `nombre` y las `ventas` de los empleados con `ventas` mayores que 300000.'),
    lesson: {
      text: t('`WHERE` keeps only the rows that pass a condition. You can use `=`, `<>`, `>`, `<`, `>=`, `<=`.', '`WHERE` se queda solo con las filas que cumplen una condición. Puedes usar `=`, `<>`, `>`, `<`, `>=`, `<=`.'),
      example: "SELECT nombre FROM clientes WHERE limitecredito >= 50000;",
    },
    starter: 'SELECT nombre, ventas\nFROM empleados\nWHERE ;',
    solution: 'SELECT nombre, ventas FROM empleados WHERE ventas > 300000;',
    check: { type: 'rows', ordered: false },
    hints: [t('After WHERE, compare the ventas column with 300000.', 'Después de WHERE, compara la columna ventas con 300000.'), t('WHERE ventas > 300000', 'WHERE ventas > 300000')],
    win: t('WHERE is the filter you will use in almost every exam question.', 'WHERE es el filtro que usarás en casi todas las preguntas del examen.'),
  },
  {
    id: 's4', island: 0, db: A, tables: ['productos'],
    title: t('Most expensive first', 'Primero lo más caro'),
    concept: t('ORDER BY', 'ORDER BY'),
    goal: t('Show the `descripcion` and `precio` of all products, from most expensive to cheapest.', 'Muestra la `descripcion` y el `precio` de todos los productos, del más caro al más barato.'),
    lesson: {
      text: t('`ORDER BY` sorts the result. `ASC` goes small to big (the default) and `DESC` goes big to small.', '`ORDER BY` ordena el resultado. `ASC` va de menor a mayor (por defecto) y `DESC` de mayor a menor.'),
      example: 'SELECT nombre, edad FROM empleados ORDER BY edad ASC;',
    },
    starter: 'SELECT descripcion, precio\nFROM productos\n;',
    solution: 'SELECT descripcion, precio FROM productos ORDER BY precio DESC;',
    check: { type: 'rows', ordered: true },
    hints: [t('Add ORDER BY at the end, using the precio column.', 'Añade ORDER BY al final usando la columna precio.'), t('ORDER BY precio DESC', 'ORDER BY precio DESC')],
    win: t('ORDER BY always goes last (only LIMIT can come after it).', 'ORDER BY siempre va al final (solo LIMIT puede ir detrás).'),
  },

  // ───────────── Island 1 · Filter Isles ─────────────
  {
    id: 'm1', island: 1, db: A, tables: ['productos'],
    title: t('Price with tax', 'Precio con IVA'),
    concept: t('Calculated columns', 'Columnas calculadas'),
    goal: t('Show `idfab`, `idproducto`, `descripcion`, `precio` and a new column `precioiva` = price + 16% tax, rounded to 2 decimals. Sort by `idfab`, then `idproducto`.', 'Muestra `idfab`, `idproducto`, `descripcion`, `precio` y una nueva columna `precioiva` = precio + 16% de IVA, redondeada a 2 decimales. Ordena por `idfab` y luego `idproducto`.'),
    lesson: {
      text: t('You can do maths in SELECT and give the new column a name with `AS`. `ROUND(x, 2)` keeps 2 decimals.', 'Puedes hacer cálculos en el SELECT y dar nombre a la nueva columna con `AS`. `ROUND(x, 2)` deja 2 decimales.'),
      example: 'SELECT nombre, ventas * 2 AS doble FROM empleados;',
    },
    starter: 'SELECT idfab, idproducto, descripcion, precio,\n       /* your calculation */ AS precioiva\nFROM productos\nORDER BY idfab, idproducto;',
    solution: 'SELECT idfab, idproducto, descripcion, precio, ROUND(precio * 1.16, 2) AS precioiva FROM productos ORDER BY idfab ASC, idproducto ASC;',
    check: { type: 'rows', ordered: true },
    hints: [t('Adding 16% is the same as multiplying by 1.16.', 'Sumar un 16% es lo mismo que multiplicar por 1.16.'), t('ROUND(precio * 1.16, 2) AS precioiva', 'ROUND(precio * 1.16, 2) AS precioiva')],
    win: t('Calculated columns with AS come up in nearly every exam.', 'Las columnas calculadas con AS salen en casi todos los exámenes.'),
  },
  {
    id: 'm2', island: 1, db: A, tables: ['pedidos'],
    title: t('Five cheapest orders', 'Los cinco pedidos más baratos'),
    concept: t('ORDER BY + LIMIT', 'ORDER BY + LIMIT'),
    goal: t("Show `numpedido`, `idproducto`, `cant`, `importe` and `precio_unit` = `importe / cant` (2 decimals) for orders with a real date (`fechapedido > '0000-00-00'`). Keep only the 5 lowest unit prices.", "Muestra `numpedido`, `idproducto`, `cant`, `importe` y `precio_unit` = `importe / cant` (2 decimales) de los pedidos con fecha real (`fechapedido > '0000-00-00'`). Quédate solo con los 5 precios unitarios más bajos."),
    lesson: {
      text: t('`LIMIT n` keeps only the first n rows. Combine it with `ORDER BY` to get "the top n". `LIMIT 2, 5` skips 2 rows, then returns 5.', '`LIMIT n` se queda con las n primeras filas. Combínalo con `ORDER BY` para obtener "los n primeros". `LIMIT 2, 5` salta 2 filas y devuelve 5.'),
      example: 'SELECT nombre, ventas FROM empleados ORDER BY ventas DESC LIMIT 3;',
    },
    starter: "SELECT numpedido, idproducto, cant, importe,\n       ROUND(importe / cant, 2) AS precio_unit\nFROM pedidos\nWHERE fechapedido > '0000-00-00'\n/* sort and keep 5 */;",
    solution: "SELECT numpedido, idproducto, cant, importe, ROUND(importe / cant, 2) AS precio_unit FROM pedidos WHERE fechapedido > '0000-00-00' ORDER BY precio_unit ASC LIMIT 5;",
    check: { type: 'rows', ordered: true },
    hints: [t('Sort by precio_unit from small to big, then cut to 5 rows.', 'Ordena por precio_unit de menor a mayor y corta a 5 filas.'), t('ORDER BY precio_unit ASC LIMIT 5', 'ORDER BY precio_unit ASC LIMIT 5')],
    win: t('You can sort by an alias like precio_unit, because ORDER BY runs after SELECT.', 'Puedes ordenar por un alias como precio_unit porque ORDER BY se ejecuta después del SELECT.'),
  },
  {
    id: 'm3', island: 1, db: A, tables: ['empleados'],
    title: t('Days on the job', 'Días en la empresa'),
    concept: t('CURDATE, DATEDIFF, YEAR', 'CURDATE, DATEDIFF, YEAR'),
    goal: t('Show `numemp`, `nombre`, `dias_contrato` (days since `contrato`) and `anio_nac` (this year minus `edad`). Sort by `numemp`.', 'Muestra `numemp`, `nombre`, `dias_contrato` (días desde `contrato`) y `anio_nac` (el año actual menos `edad`). Ordena por `numemp`.'),
    lesson: {
      text: t('`CURDATE()` is today. `DATEDIFF(a, b)` gives the days from b to a. `YEAR(date)` takes the year out of a date.', '`CURDATE()` es hoy. `DATEDIFF(a, b)` da los días de b a a. `YEAR(fecha)` saca el año de una fecha.'),
      example: "SELECT DATEDIFF(CURDATE(), '2024-01-01') AS dias;",
    },
    starter: 'SELECT numemp, nombre,\n       /* days */ AS dias_contrato,\n       /* birth year */ AS anio_nac\nFROM empleados\nORDER BY numemp;',
    solution: 'SELECT numemp, nombre, DATEDIFF(CURDATE(), contrato) AS dias_contrato, YEAR(CURDATE()) - edad AS anio_nac FROM empleados ORDER BY numemp ASC;',
    check: { type: 'rows', ordered: true },
    hints: [t('Put today first in DATEDIFF: DATEDIFF(CURDATE(), contrato).', 'Pon hoy primero en DATEDIFF: DATEDIFF(CURDATE(), contrato).'), t('For the year: YEAR(CURDATE()) - edad', 'Para el año: YEAR(CURDATE()) - edad')],
    win: t('Order matters in DATEDIFF: newer date first, or you get negative days.', 'El orden importa en DATEDIFF: la fecha más nueva primero o saldrán días negativos.'),
  },
  {
    id: 'm4', island: 1, db: A, tables: ['empleados'],
    title: t('Who has no office?', '¿Quién no tiene oficina?'),
    concept: t('IS NULL', 'IS NULL'),
    goal: t('Find employees with no office assigned. Show `numemp` and `nombre`.', 'Encuentra los empleados sin oficina asignada. Muestra `numemp` y `nombre`.'),
    lesson: {
      text: t('`NULL` means "unknown". Nothing is ever equal to NULL, not even NULL, so `= NULL` never matches. Use `IS NULL` or `IS NOT NULL`.', '`NULL` significa "desconocido". Nada es igual a NULL, ni siquiera NULL, así que `= NULL` nunca encuentra nada. Usa `IS NULL` o `IS NOT NULL`.'),
      example: 'SELECT ciudad FROM oficinas WHERE numemp IS NOT NULL;',
      tip: t('Try `= NULL` first and see what happens. That is the exam trap.', 'Prueba primero con `= NULL` y mira qué pasa. Esa es la trampa del examen.'),
    },
    starter: 'SELECT numemp, nombre\nFROM empleados\nWHERE ;',
    solution: 'SELECT numemp, nombre FROM empleados WHERE oficina IS NULL;',
    check: { type: 'rows', ordered: false },
    hints: [t('The column to check is oficina.', 'La columna a comprobar es oficina.'), t('WHERE oficina IS NULL', 'WHERE oficina IS NULL')],
    win: t('Remember: IS NULL, never = NULL.', 'Recuerda: IS NULL, nunca = NULL.'),
  },
  {
    id: 'm5', island: 1, db: A, tables: ['oficinas'],
    title: t('North and east offices', 'Oficinas del norte y del este'),
    concept: t('IN + AND', 'IN + AND'),
    goal: t("Show `oficinas`, `ciudad`, `region` for offices in region 'norte' or 'este' that have a manager (`numemp` is not NULL). Sort by `oficinas`.", "Muestra `oficinas`, `ciudad`, `region` de las oficinas de la región 'norte' o 'este' que tienen director (`numemp` no es NULL). Ordena por `oficinas`."),
    lesson: {
      text: t("`x IN ('a', 'b')` is a short way to write `x = 'a' OR x = 'b'`. Join conditions with `AND` when both must be true.", "`x IN ('a', 'b')` es una forma corta de escribir `x = 'a' OR x = 'b'`. Une condiciones con `AND` cuando deben cumplirse las dos."),
      example: 'SELECT nombre FROM empleados WHERE oficina IN (11, 12) AND edad > 40;',
    },
    starter: 'SELECT oficinas, ciudad, region\nFROM oficinas\nWHERE \nORDER BY oficinas;',
    solution: "SELECT oficinas, ciudad, region FROM oficinas WHERE region IN ('norte', 'este') AND numemp IS NOT NULL ORDER BY oficinas ASC;",
    check: { type: 'rows', ordered: true },
    hints: [t("Two conditions: region IN (...) AND numemp IS NOT NULL.", "Dos condiciones: region IN (...) AND numemp IS NOT NULL."), t("WHERE region IN ('norte', 'este') AND numemp IS NOT NULL", "WHERE region IN ('norte', 'este') AND numemp IS NOT NULL")],
    win: t('IN keeps long OR lists short and readable.', 'IN hace cortas y legibles las listas largas de OR.'),
  },
  {
    id: 'm6', island: 1, db: A, tables: ['clientes'],
    title: t('Name detective', 'Detective de nombres'),
    concept: t('LIKE with % wildcards', 'LIKE con comodines %'),
    goal: t("Find clients whose `nombre` starts with 'Julia' or ends with 'x'. Show `numclie` and `nombre`, sorted by `numclie`.", "Encuentra los clientes cuyo `nombre` empieza por 'Julia' o termina en 'x'. Muestra `numclie` y `nombre`, ordenados por `numclie`."),
    lesson: {
      text: t("`LIKE` matches text patterns. `%` means \"any text\" and `_` means \"exactly one character\". `'Ana%'` starts with Ana, `'%ez'` ends with ez.", "`LIKE` busca patrones de texto. `%` significa \"cualquier texto\" y `_` \"exactamente un carácter\". `'Ana%'` empieza por Ana, `'%ez'` termina en ez."),
      example: "SELECT nombre FROM empleados WHERE nombre LIKE '%Pérez%';",
    },
    starter: 'SELECT numclie, nombre\nFROM clientes\nWHERE \nORDER BY numclie;',
    solution: "SELECT numclie, nombre FROM clientes WHERE nombre LIKE 'Julia%' OR nombre LIKE '%x' ORDER BY numclie ASC;",
    check: { type: 'rows', ordered: true },
    hints: [t('You need two LIKE conditions joined by OR.', 'Necesitas dos condiciones LIKE unidas con OR.'), t("nombre LIKE 'Julia%' OR nombre LIKE '%x'", "nombre LIKE 'Julia%' OR nombre LIKE '%x'")],
    win: t('Where you put the % decides "starts with", "ends with" or "contains".', 'Dónde pones el % decide "empieza por", "termina en" o "contiene".'),
  },
  {
    id: 'm7', island: 1, db: E, tables: ['SUSCRIPCION'],
    title: t('Active subscriptions', 'Suscripciones activas'),
    concept: t('A new database: EMPRESA1', 'Otra base de datos: EMPRESA1'),
    goal: t("Now we switch to the EMPRESA1 database. Show `id`, `id_empresa`, `plan`, `fecha_inicio` of subscriptions whose `estado` is 'ACTIVA', newest first.", "Ahora pasamos a la base de datos EMPRESA1. Muestra `id`, `id_empresa`, `plan`, `fecha_inicio` de las suscripciones con `estado` 'ACTIVA', las más nuevas primero."),
    lesson: {
      text: t('Same SQL, different tables. Dates sort correctly when written as YYYY-MM-DD, so `DESC` puts the newest first.', 'El mismo SQL, otras tablas. Las fechas en formato AAAA-MM-DD se ordenan bien, así que `DESC` pone las más nuevas primero.'),
      example: "SELECT nombre, alta FROM USUARIO ORDER BY alta DESC;",
    },
    starter: 'SELECT id, id_empresa, plan, fecha_inicio\nFROM SUSCRIPCION\nWHERE \nORDER BY ;',
    solution: "SELECT id, id_empresa, plan, fecha_inicio FROM SUSCRIPCION WHERE estado = 'ACTIVA' ORDER BY fecha_inicio DESC;",
    check: { type: 'rows', ordered: true },
    hints: [t("Filter on estado and sort on fecha_inicio.", "Filtra por estado y ordena por fecha_inicio."), t("WHERE estado = 'ACTIVA' ORDER BY fecha_inicio DESC", "WHERE estado = 'ACTIVA' ORDER BY fecha_inicio DESC")],
    win: t('Island cleared! Text values go inside single quotes: estado = \'ACTIVA\'.', '¡Isla superada! Los textos van entre comillas simples: estado = \'ACTIVA\'.'),
  },

  // ───────────── Island 2 · Join Jungle ─────────────
  {
    id: 'm8', island: 2, db: A, tables: ['pedidos', 'empleados', 'clientes'],
    title: t('Big orders, real names', 'Pedidos grandes, nombres reales'),
    concept: t('INNER JOIN (3 tables)', 'INNER JOIN (3 tablas)'),
    goal: t('For orders with `importe` over 25000, show `numpedido`, the seller name as `vendedor`, the client name as `cliente`, and `importe`. Biggest first.', 'Para los pedidos con `importe` mayor que 25000, muestra `numpedido`, el nombre del vendedor como `vendedor`, el del cliente como `cliente` e `importe`. Los mayores primero.'),
    lesson: {
      text: t('`pedidos` only stores numbers (`numemp`, `numclie`). `JOIN ... ON` looks up the matching row in another table so you can show names. Short aliases (`p`, `e`, `c`) save typing.', '`pedidos` solo guarda números (`numemp`, `numclie`). `JOIN ... ON` busca la fila que coincide en otra tabla para poder mostrar nombres. Los alias cortos (`p`, `e`, `c`) ahorran escribir.'),
      example: 'SELECT c.nombre, e.nombre AS vendedor\nFROM clientes c\nINNER JOIN empleados e ON c.numemp = e.numemp;',
    },
    starter: 'SELECT p.numpedido, e.nombre AS vendedor, c.nombre AS cliente, p.importe\nFROM pedidos p\nINNER JOIN empleados e ON \nINNER JOIN clientes c ON \nWHERE \nORDER BY p.importe DESC;',
    solution: 'SELECT p.numpedido, e.nombre AS vendedor, c.nombre AS cliente, p.importe FROM pedidos p INNER JOIN empleados e ON p.numemp = e.numemp INNER JOIN clientes c ON p.numclie = c.numclie WHERE p.importe > 25000 ORDER BY p.importe DESC;',
    check: { type: 'rows', ordered: true },
    hints: [t('Match the shared numbers: p.numemp with e.numemp, p.numclie with c.numclie.', 'Une los números comunes: p.numemp con e.numemp y p.numclie con c.numclie.'), t('... ON p.numemp = e.numemp ... ON p.numclie = c.numclie WHERE p.importe > 25000', '... ON p.numemp = e.numemp ... ON p.numclie = c.numclie WHERE p.importe > 25000')],
    win: t('Each JOIN needs its own ON condition. Forget one and every row gets paired with every other row.', 'Cada JOIN necesita su ON. Si olvidas uno, cada fila se empareja con todas las demás.'),
  },
  {
    id: 'm9', island: 2, db: E, tables: ['LOG', 'USUARIO', 'EMPRESA', 'APLICACION'],
    title: t('Trace the errors', 'Rastrea los errores'),
    concept: t('INNER JOIN (4 tables)', 'INNER JOIN (4 tablas)'),
    goal: t("For every `LOG` row whose `evento` is 'ERROR', show the company as `empresa`, the user as `usuario`, the app as `app`, and `ts`. Newest first.", "Para cada fila de `LOG` con `evento` 'ERROR', muestra la empresa como `empresa`, el usuario como `usuario`, la app como `app` y `ts`. Las más nuevas primero."),
    lesson: {
      text: t('Follow the chain of keys: LOG → USUARIO (who) → EMPRESA (their company), and LOG → APLICACION (which app).', 'Sigue la cadena de claves: LOG → USUARIO (quién) → EMPRESA (su empresa), y LOG → APLICACION (qué app).'),
      example: 'SELECT u.nombre, e.nombre AS empresa\nFROM USUARIO u\nJOIN EMPRESA e ON u.id_empresa = e.id;',
    },
    starter: "SELECT e.nombre AS empresa, u.nombre AS usuario, a.nombre AS app, l.ts\nFROM LOG l\nINNER JOIN USUARIO u ON l.id_usuario = u.id\n/* join EMPRESA and APLICACION */\nWHERE l.evento = 'ERROR'\nORDER BY l.ts DESC;",
    solution: "SELECT e.nombre AS empresa, u.nombre AS usuario, a.nombre AS app, l.ts FROM LOG l INNER JOIN USUARIO u ON l.id_usuario = u.id INNER JOIN EMPRESA e ON u.id_empresa = e.id INNER JOIN APLICACION a ON l.id_app = a.id WHERE l.evento = 'ERROR' ORDER BY l.ts DESC;",
    check: { type: 'rows', ordered: true },
    hints: [t('EMPRESA connects through the user (u.id_empresa). APLICACION connects through the log (l.id_app).', 'EMPRESA se une por el usuario (u.id_empresa). APLICACION se une por el log (l.id_app).'), t('INNER JOIN EMPRESA e ON u.id_empresa = e.id INNER JOIN APLICACION a ON l.id_app = a.id', 'INNER JOIN EMPRESA e ON u.id_empresa = e.id INNER JOIN APLICACION a ON l.id_app = a.id')],
    win: t('Four tables, three ON conditions: always one fewer than the number of tables.', 'Cuatro tablas, tres condiciones ON: siempre una menos que el número de tablas.'),
  },
  {
    id: 'm10', island: 2, db: A, tables: ['empleados'],
    title: t('Beating the boss', 'Superar al jefe'),
    concept: t('Self-join', 'Auto-join'),
    goal: t('Find employees whose quota (`couta`) is higher than their boss\'s. Show `emp.nombre`, `emp.couta`, the boss name as `jefe` and boss quota as `couta_jefe`. Sort by `emp.numemp`.', 'Encuentra los empleados cuya cuota (`couta`) es mayor que la de su jefe. Muestra `emp.nombre`, `emp.couta`, el nombre del jefe como `jefe` y su cuota como `couta_jefe`. Ordena por `emp.numemp`.'),
    lesson: {
      text: t('A table can join with itself. Give it two aliases, here `emp` (the worker) and `jefe` (the boss), and connect `emp.jefe = jefe.numemp`.', 'Una tabla puede unirse consigo misma. Dale dos alias, aquí `emp` (el empleado) y `jefe` (el jefe), y une `emp.jefe = jefe.numemp`.'),
      example: 'SELECT emp.nombre, jefe.nombre AS su_jefe\nFROM empleados emp\nJOIN empleados jefe ON emp.jefe = jefe.numemp;',
      tip: t('Exam trap: the column is spelled `couta`, not `cuota`.', 'Trampa de examen: la columna se escribe `couta`, no `cuota`.'),
    },
    starter: 'SELECT emp.nombre, emp.couta, jefe.nombre AS jefe, jefe.couta AS couta_jefe\nFROM empleados emp\nINNER JOIN empleados jefe ON \nWHERE \nORDER BY emp.numemp;',
    solution: 'SELECT emp.nombre, emp.couta, jefe.nombre AS jefe, jefe.couta AS couta_jefe FROM empleados emp INNER JOIN empleados jefe ON emp.jefe = jefe.numemp WHERE emp.couta > jefe.couta ORDER BY emp.numemp ASC;',
    check: { type: 'rows', ordered: true },
    hints: [t('ON emp.jefe = jefe.numemp, then compare the two quotas in WHERE.', 'ON emp.jefe = jefe.numemp y luego compara las dos cuotas en el WHERE.'), t('WHERE emp.couta > jefe.couta', 'WHERE emp.couta > jefe.couta')],
    win: t('Self-joins are how you compare rows of the same table, like workers and bosses.', 'Los auto-joins sirven para comparar filas de la misma tabla, como empleados y jefes.'),
  },
  {
    id: 'm11', island: 2, db: E, tables: ['EMPRESA', 'SUSCRIPCION'],
    title: t('Companies with nothing active', 'Empresas sin nada activo'),
    concept: t('LEFT JOIN + IS NULL', 'LEFT JOIN + IS NULL'),
    goal: t("List the `nombre` of every company that has **no** 'ACTIVA' subscription, sorted by name. Use `LEFT JOIN` and `IS NULL`.", "Lista el `nombre` de cada empresa que **no** tiene ninguna suscripción 'ACTIVA', ordenadas por nombre. Usa `LEFT JOIN` e `IS NULL`."),
    lesson: {
      text: t('`LEFT JOIN` keeps every row from the left table. When nothing matches, the right side is filled with NULL, so `WHERE right.id IS NULL` finds the rows with no match.', '`LEFT JOIN` conserva todas las filas de la tabla izquierda. Si no hay coincidencia, la parte derecha se rellena con NULL, así que `WHERE derecha.id IS NULL` encuentra las filas sin pareja.'),
      example: 'SELECT c.nombre\nFROM clientes c\nLEFT JOIN pedidos p ON c.numclie = p.numclie\nWHERE p.codigo IS NULL;',
      tip: t("Exam trap: put `s.estado = 'ACTIVA'` inside ON, not in WHERE. In WHERE it removes the NULL rows and your LEFT JOIN acts like an INNER JOIN.", "Trampa de examen: pon `s.estado = 'ACTIVA'` dentro del ON, no en el WHERE. En el WHERE elimina las filas NULL y tu LEFT JOIN funciona como un INNER JOIN."),
    },
    starter: 'SELECT e.nombre\nFROM EMPRESA e\nLEFT JOIN SUSCRIPCION s\n  ON e.id = s.id_empresa\nWHERE \nORDER BY e.nombre;',
    solution: "SELECT e.nombre FROM EMPRESA e LEFT JOIN SUSCRIPCION s ON e.id = s.id_empresa AND s.estado = 'ACTIVA' WHERE s.id IS NULL ORDER BY e.nombre ASC;",
    check: { type: 'rows', ordered: true },
    linter: { checkLeftJoinWhereTrap: true },
    hints: [t("Add AND s.estado = 'ACTIVA' to the ON line.", "Añade AND s.estado = 'ACTIVA' a la línea del ON."), t('Then in WHERE keep only companies where s.id IS NULL.', 'Después, en el WHERE, quédate solo con las empresas donde s.id IS NULL.')],
    blank: {
      hints: [t("Start with SELECT e.nombre FROM EMPRESA e LEFT JOIN SUSCRIPCION s ON e.id = s.id_empresa AND s.estado = 'ACTIVA'. The 'ACTIVA' test goes inside the ON.", "Empieza con SELECT e.nombre FROM EMPRESA e LEFT JOIN SUSCRIPCION s ON e.id = s.id_empresa AND s.estado = 'ACTIVA'. La condición 'ACTIVA' va dentro del ON."), t('Then WHERE s.id IS NULL keeps only the companies with no match, and ORDER BY e.nombre sorts them.', 'Después, WHERE s.id IS NULL deja solo las empresas sin coincidencia, y ORDER BY e.nombre las ordena.')],
    },
    win: t('This "anti-join" pattern finds things that are missing. It is a classic exam question.', 'Este patrón "anti-join" encuentra lo que falta. Es una pregunta clásica de examen.'),
  },
  {
    id: 'm12', island: 2, db: A, tables: ['pedidos'],
    title: t('Sales totals per seller', 'Totales por vendedor'),
    concept: t('GROUP BY + HAVING', 'GROUP BY + HAVING'),
    goal: t('For each seller (`numemp`) in `pedidos`, show `num_pedidos` (how many orders) and `total_importe` (sum of `importe`). Keep only sellers whose total is over 30000. Biggest total first.', 'Para cada vendedor (`numemp`) de `pedidos`, muestra `num_pedidos` (cuántos pedidos) y `total_importe` (suma de `importe`). Quédate solo con los que superan 30000. El mayor total primero.'),
    lesson: {
      text: t('`GROUP BY` squashes rows into one per group, and `COUNT`, `SUM`, `AVG`, `MAX` and `MIN` summarise each group. To filter groups, use `HAVING`. `WHERE` runs before grouping, so it can\'t see `SUM`.', '`GROUP BY` agrupa las filas en una por grupo, y `COUNT`, `SUM`, `AVG`, `MAX` y `MIN` resumen cada grupo. Para filtrar grupos usa `HAVING`. `WHERE` va antes de agrupar y no puede ver `SUM`.'),
      example: 'SELECT oficina, COUNT(*) AS personas\nFROM empleados\nGROUP BY oficina\nHAVING COUNT(*) >= 2;',
      tip: t('MariaDB rule: every column in SELECT must be in GROUP BY or inside an aggregate.', 'Regla de MariaDB: cada columna del SELECT debe estar en el GROUP BY o dentro de una función de agregado.'),
    },
    starter: 'SELECT numemp, COUNT(*) AS num_pedidos, SUM(importe) AS total_importe\nFROM pedidos\nGROUP BY numemp\n\nORDER BY total_importe DESC;',
    solution: 'SELECT numemp, COUNT(*) AS num_pedidos, SUM(importe) AS total_importe FROM pedidos GROUP BY numemp HAVING SUM(importe) > 30000 ORDER BY total_importe DESC;',
    check: { type: 'rows', ordered: true },
    hints: [t('Add a HAVING line between GROUP BY and ORDER BY.', 'Añade una línea HAVING entre GROUP BY y ORDER BY.'), t('HAVING SUM(importe) > 30000', 'HAVING SUM(importe) > 30000')],
    blank: {
      hints: [t('SELECT numemp, COUNT(*) AS num_pedidos, SUM(importe) AS total_importe FROM pedidos GROUP BY numemp, then filter the groups and sort.', 'SELECT numemp, COUNT(*) AS num_pedidos, SUM(importe) AS total_importe FROM pedidos GROUP BY numemp, y después filtra los grupos y ordena.'), t('Filter groups with HAVING SUM(importe) > 30000 (after GROUP BY), then ORDER BY total_importe DESC.', 'Filtra los grupos con HAVING SUM(importe) > 30000 (después del GROUP BY) y luego ORDER BY total_importe DESC.')],
    },
    win: t('Order to remember: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY.', 'Orden para recordar: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY.'),
  },

  // ───────────── Island 3 · Change Volcano ─────────────
  {
    id: 'm13', island: 3, db: A, tables: ['oficinas'],
    title: t('Make a backup first', 'Primero, una copia'),
    concept: t('CREATE TABLE ... AS SELECT', 'CREATE TABLE ... AS SELECT'),
    goal: t('Before changing anything, create a table `oficinas2` that is an exact copy of `oficinas`.', 'Antes de cambiar nada, crea una tabla `oficinas2` que sea una copia exacta de `oficinas`.'),
    lesson: {
      text: t('`CREATE TABLE new AS SELECT ...` builds a new table from any query result. With `SELECT *` it\'s a full copy, your safety net before UPDATE or DELETE.', '`CREATE TABLE nueva AS SELECT ...` crea una tabla a partir del resultado de una consulta. Con `SELECT *` es una copia completa, tu red de seguridad antes de un UPDATE o DELETE.'),
      example: "CREATE TABLE reps AS\nSELECT * FROM empleados WHERE titulo = 'Representante';",
      tip: t('In this island, every Run starts from fresh tables, so you can experiment safely.', 'En esta isla cada ejecución empieza con tablas nuevas, así que puedes experimentar sin miedo.'),
    },
    starter: 'CREATE TABLE oficinas2 AS\n;',
    solution: 'CREATE TABLE oficinas2 AS SELECT * FROM oficinas;',
    check: { type: 'state', verify: 'SELECT * FROM oficinas2 ORDER BY oficinas' },
    linter: { allowDdl: true },
    hints: [t('After AS, write a query that selects everything from oficinas.', 'Después de AS, escribe una consulta que seleccione todo de oficinas.'), t('CREATE TABLE oficinas2 AS SELECT * FROM oficinas;', 'CREATE TABLE oficinas2 AS SELECT * FROM oficinas;')],
    win: t('Backup ready. Now changes are not scary.', 'Copia lista. Ahora los cambios no dan miedo.'),
  },
  {
    id: 'm14', island: 3, db: A, tables: ['productos'],
    title: t('Price rise for aci', 'Subida de precios de aci'),
    concept: t('UPDATE ... WHERE', 'UPDATE ... WHERE'),
    goal: t("Raise the `precio` of every product made by `idfab = 'aci'` by 5%, rounded to 2 decimals. All other products must stay the same.", "Sube un 5% el `precio` de todos los productos del fabricante `idfab = 'aci'`, redondeado a 2 decimales. El resto de productos no debe cambiar."),
    lesson: {
      text: t('`UPDATE table SET column = new value WHERE condition`. Without `WHERE`, every row changes!', '`UPDATE tabla SET columna = nuevo valor WHERE condición`. Sin `WHERE`, ¡cambian todas las filas!'),
      example: 'UPDATE empleados SET edad = edad + 1 WHERE numemp = 101;',
    },
    starter: 'UPDATE productos\nSET precio = ROUND(precio * 1.05, 2)\nWHERE ;',
    solution: "UPDATE productos SET precio = ROUND(precio * 1.05, 2) WHERE idfab = 'aci';",
    check: { type: 'state', verify: 'SELECT idfab, idproducto, descripcion, ROUND(precio, 2) AS precio FROM productos ORDER BY idfab, idproducto' },
    linter: { allowDml: true },
    hints: [t('Only the WHERE is missing. Which column holds the maker?', 'Solo falta el WHERE. ¿Qué columna guarda el fabricante?'), t("WHERE idfab = 'aci'", "WHERE idfab = 'aci'")],
    blank: {
      hints: [t('UPDATE productos SET precio = ROUND(precio * 1.05, 2) ... and a WHERE. Which column holds the maker?', 'UPDATE productos SET precio = ROUND(precio * 1.05, 2) ... y un WHERE. ¿Qué columna guarda el fabricante?'), t("UPDATE productos SET precio = ROUND(precio * 1.05, 2) WHERE idfab = 'aci';", "UPDATE productos SET precio = ROUND(precio * 1.05, 2) WHERE idfab = 'aci';")],
    },
    win: t('Look at the table: only the aci rows changed. That is what WHERE protects.', 'Mira la tabla: solo cambiaron las filas de aci. Eso es lo que protege el WHERE.'),
  },
  {
    id: 'm15', island: 3, db: A, tables: ['oficinas'],
    title: t('Open a Madrid office', 'Abre una oficina en Madrid'),
    concept: t('INSERT INTO ... VALUES', 'INSERT INTO ... VALUES'),
    goal: t("Add office 30 in 'Madrid', region 'Centro', with no manager (`numemp` NULL), `objetivo` 100000 and no `ventas` (NULL).", "Añade la oficina 30 en 'Madrid', región 'Centro', sin director (`numemp` NULL), `objetivo` 100000 y sin `ventas` (NULL)."),
    lesson: {
      text: t('`INSERT INTO table VALUES (...)` adds one row. Values go in the same order as the table\'s columns: here `oficinas, ciudad, region, numemp, objetivo, ventas`.', '`INSERT INTO tabla VALUES (...)` añade una fila. Los valores van en el mismo orden que las columnas: aquí `oficinas, ciudad, region, numemp, objetivo, ventas`.'),
      example: "INSERT INTO clientes VALUES (2200, 'Nuevo SL', 101, 20000);",
    },
    starter: "INSERT INTO oficinas\nVALUES (30, 'Madrid', 'Centro', );",
    solution: "INSERT INTO oficinas VALUES (30, 'Madrid', 'Centro', NULL, 100000, NULL);",
    check: { type: 'state', verify: 'SELECT * FROM oficinas ORDER BY oficinas' },
    linter: { allowDml: true },
    hints: [t('Three values left: numemp, objetivo, ventas.', 'Faltan tres valores: numemp, objetivo, ventas.'), t('..., NULL, 100000, NULL);', '..., NULL, 100000, NULL);')],
    win: t('A new row appeared at the bottom. Write NULL without quotes.', 'Ha aparecido una fila nueva al final. NULL se escribe sin comillas.'),
  },
  {
    id: 'm16', island: 3, db: A, tables: ['empleados', 'oficinas'],
    title: t('Moving day', 'Día de mudanza'),
    concept: t('UPDATE a foreign key', 'UPDATE de una clave ajena'),
    goal: t('Office 30 now exists. Move every employee from `oficina` 21 to `oficina` 30.', 'La oficina 30 ya existe. Pasa a todos los empleados de la `oficina` 21 a la `oficina` 30.'),
    lesson: {
      text: t('The WHERE picks who moves, and SET says where they go. You can update several rows at once.', 'El WHERE elige quién se mueve y el SET dice adónde va. Puedes actualizar varias filas a la vez.'),
      example: 'UPDATE clientes SET numemp = 102 WHERE numemp = 105;',
    },
    setup: "INSERT INTO oficinas VALUES (30, 'Madrid', 'Centro', NULL, 100000, NULL);",
    starter: 'UPDATE empleados\nSET \nWHERE oficina = 21;',
    solution: 'UPDATE empleados SET oficina = 30 WHERE oficina = 21;',
    check: { type: 'state', verify: 'SELECT numemp, nombre, oficina FROM empleados ORDER BY numemp' },
    linter: { allowDml: true },
    hints: [t('SET the oficina column to the new number.', 'Pon con SET la columna oficina al nuevo número.'), t('SET oficina = 30', 'SET oficina = 30')],
    win: t('Two people moved in one statement.', 'Dos personas se han mudado con una sola sentencia.'),
  },
  {
    id: 'm17', island: 3, db: A, tables: ['pedidos'],
    title: t('Delete some orders', 'Borra unos pedidos'),
    concept: t('DELETE ... WHERE', 'DELETE ... WHERE'),
    goal: t('Delete every order in `pedidos` handled by employee `numemp = 105`.', 'Borra todos los pedidos de `pedidos` gestionados por el empleado `numemp = 105`.'),
    lesson: {
      text: t('`DELETE FROM table WHERE condition` removes the matching rows. Like UPDATE, forgetting WHERE removes everything.', '`DELETE FROM tabla WHERE condición` elimina las filas que cumplen la condición. Como con UPDATE, sin WHERE se borra todo.'),
      example: "DELETE FROM clientes WHERE limitecredito < 1000;",
      tip: t('Pro habit: run a SELECT with the same WHERE first to see what will go.', 'Buen hábito: ejecuta antes un SELECT con el mismo WHERE para ver qué se borrará.'),
    },
    starter: 'DELETE FROM pedidos\nWHERE ;',
    solution: 'DELETE FROM pedidos WHERE numemp = 105;',
    check: { type: 'state', verify: 'SELECT codigo, numpedido, numemp, importe FROM pedidos ORDER BY codigo' },
    linter: { allowDml: true },
    hints: [t('Filter on the numemp column.', 'Filtra por la columna numemp.'), t('WHERE numemp = 105', 'WHERE numemp = 105')],
    win: t('The rows are gone, and nothing else was touched.', 'Las filas han desaparecido y no se ha tocado nada más.'),
  },
  {
    id: 'm18', island: 3, db: A, tables: ['oficinas', 'empleados'],
    title: t('Close empty offices', 'Cierra las oficinas vacías'),
    concept: t('DELETE with NOT IN', 'DELETE con NOT IN'),
    goal: t('Delete every office that has no employees, i.e. its number never appears in `empleados.oficina`.', 'Borra todas las oficinas que no tienen empleados, es decir, cuyo número no aparece nunca en `empleados.oficina`.'),
    lesson: {
      text: t('`NOT IN (subquery)` keeps rows whose value is not in the list. But if the list contains a NULL, NOT IN matches nothing at all! Filter NULLs out inside the subquery.', '`NOT IN (subconsulta)` se queda con las filas cuyo valor no está en la lista. Pero si la lista contiene un NULL, NOT IN no encuentra nada. Quita los NULL dentro de la subconsulta.'),
      example: 'SELECT nombre FROM clientes\nWHERE numclie NOT IN (SELECT numclie FROM pedidos);',
      tip: t('One employee has `oficina` = NULL. Try it without `IS NOT NULL` and watch nothing get deleted.', 'Un empleado tiene `oficina` = NULL. Pruébalo sin `IS NOT NULL` y verás que no se borra nada.'),
    },
    starter: 'DELETE FROM oficinas\nWHERE oficinas NOT IN (\n  SELECT DISTINCT oficina FROM empleados\n);',
    solution: 'DELETE FROM oficinas WHERE oficinas NOT IN (SELECT DISTINCT oficina FROM empleados WHERE oficina IS NOT NULL);',
    check: { type: 'state', verify: 'SELECT oficinas, ciudad, region FROM oficinas ORDER BY oficinas' },
    linter: { allowDml: true },
    hints: [t('Run the starter as it is. Why did nothing disappear? Look for a NULL.', 'Ejecuta el código inicial tal cual. ¿Por qué no desaparece nada? Busca un NULL.'), t('Add WHERE oficina IS NOT NULL inside the subquery.', 'Añade WHERE oficina IS NOT NULL dentro de la subconsulta.')],
    blank: {
      hints: [t('First try NOT IN with a subquery on empleados.oficina. Why does nothing disappear? Look for a NULL.', 'Prueba primero NOT IN con una subconsulta sobre empleados.oficina. ¿Por qué no desaparece nada? Busca un NULL.'), t('Add WHERE oficina IS NOT NULL inside the subquery.', 'Añade WHERE oficina IS NOT NULL dentro de la subconsulta.')],
    },
    win: t('NOT IN plus a NULL equals zero rows. Now you know the trap.', 'NOT IN más un NULL da cero filas. Ya conoces la trampa.'),
  },
  {
    id: 'm18r', island: 3, db: A, tables: ['oficinas', 'oficinas2'],
    title: t('Undo with the backup', 'Deshaz con la copia'),
    concept: t('REPLACE INTO ... SELECT', 'REPLACE INTO ... SELECT'),
    goal: t('Oops! The empty offices were deleted, but we have the `oficinas2` backup. Put all the missing offices back into `oficinas`.', '¡Ups! Se borraron las oficinas vacías, pero tenemos la copia `oficinas2`. Devuelve a `oficinas` todas las que faltan.'),
    lesson: {
      text: t('`REPLACE INTO` works like INSERT, but if a row with the same primary key already exists, it replaces it instead of failing. Perfect for restoring from a backup.', '`REPLACE INTO` funciona como INSERT, pero si ya existe una fila con la misma clave primaria, la sustituye en lugar de dar error. Perfecto para restaurar desde una copia.'),
      example: 'REPLACE INTO productos SELECT * FROM productos_copia;',
    },
    setup: 'CREATE TABLE oficinas2 AS SELECT * FROM oficinas; DELETE FROM oficinas WHERE oficinas NOT IN (SELECT DISTINCT oficina FROM empleados WHERE oficina IS NOT NULL);',
    starter: 'REPLACE INTO oficinas\n;',
    solution: 'REPLACE INTO oficinas SELECT * FROM oficinas2;',
    check: { type: 'state', verify: 'SELECT * FROM oficinas ORDER BY oficinas' },
    linter: { allowDml: true },
    hints: [t('Take every row from oficinas2.', 'Toma todas las filas de oficinas2.'), t('REPLACE INTO oficinas SELECT * FROM oficinas2;', 'REPLACE INTO oficinas SELECT * FROM oficinas2;')],
    win: t('Island cleared! Backups plus REPLACE INTO turn mistakes into a 1-line fix.', '¡Isla superada! Una copia más REPLACE INTO convierte un error en un arreglo de una línea.'),
  },

  // ───────────── Island 4 · Subquery Caves ─────────────
  {
    id: 'm19', island: 4, db: A, tables: ['empleados'],
    title: t('Above average', 'Por encima de la media'),
    concept: t('Scalar subquery', 'Subconsulta escalar'),
    goal: t('Show `numemp`, `nombre`, `ventas` of employees who sold more than the average of all employees. Highest first.', 'Muestra `numemp`, `nombre`, `ventas` de los empleados que vendieron más que la media de todos. Los mayores primero.'),
    lesson: {
      text: t('A query in brackets that returns one single value can be used like a number: `WHERE x > (SELECT AVG(x) FROM t)`.', 'Una consulta entre paréntesis que devuelve un solo valor puede usarse como un número: `WHERE x > (SELECT AVG(x) FROM t)`.'),
      example: 'SELECT descripcion FROM productos\nWHERE precio = (SELECT MAX(precio) FROM productos);',
    },
    starter: 'SELECT numemp, nombre, ventas\nFROM empleados\nWHERE ventas > ( )\nORDER BY ventas DESC;',
    solution: 'SELECT numemp, nombre, ventas FROM empleados WHERE ventas > (SELECT AVG(ventas) FROM empleados) ORDER BY ventas DESC;',
    check: { type: 'rows', ordered: true },
    hints: [t('Inside the brackets, compute the average of ventas.', 'Dentro del paréntesis, calcula la media de ventas.'), t('(SELECT AVG(ventas) FROM empleados)', '(SELECT AVG(ventas) FROM empleados)')],
    win: t('You can\'t write WHERE ventas > AVG(ventas), but a subquery does exactly that.', 'No puedes escribir WHERE ventas > AVG(ventas), pero una subconsulta hace justo eso.'),
  },
  {
    id: 'm20', island: 4, db: A, tables: ['clientes', 'pedidos'],
    title: t('Clients who never ordered', 'Clientes que nunca pidieron'),
    concept: t('NOT IN (subquery)', 'NOT IN (subconsulta)'),
    goal: t('Show `numclie` and `nombre` of clients with zero orders in `pedidos`. Sort by `numclie`.', 'Muestra `numclie` y `nombre` de los clientes sin ningún pedido en `pedidos`. Ordena por `numclie`.'),
    lesson: {
      text: t('The subquery builds a list of clients who did order; `NOT IN` keeps everyone else. Remember the NULL trap: add `IS NOT NULL` in the subquery to be safe.', 'La subconsulta crea la lista de clientes que sí pidieron; `NOT IN` se queda con el resto. Recuerda la trampa del NULL: añade `IS NOT NULL` en la subconsulta por seguridad.'),
      example: 'SELECT nombre FROM empleados\nWHERE numemp IN (SELECT numemp FROM pedidos);',
    },
    starter: 'SELECT numclie, nombre\nFROM clientes\nWHERE numclie NOT IN ( )\nORDER BY numclie;',
    solution: 'SELECT numclie, nombre FROM clientes WHERE numclie NOT IN (SELECT DISTINCT numclie FROM pedidos WHERE numclie IS NOT NULL) ORDER BY numclie ASC;',
    check: { type: 'rows', ordered: true },
    hints: [t('The list should be every numclie that appears in pedidos.', 'La lista debe ser cada numclie que aparece en pedidos.'), t('(SELECT DISTINCT numclie FROM pedidos WHERE numclie IS NOT NULL)', '(SELECT DISTINCT numclie FROM pedidos WHERE numclie IS NOT NULL)')],
    win: t('IN / NOT IN with a subquery: "is it on the list or not?"', 'IN / NOT IN con subconsulta: "¿está en la lista o no?"'),
  },
  {
    id: 'm21', island: 4, db: A, tables: ['empleados'],
    title: t('Beat at least one', 'Gana al menos a uno'),
    concept: t('> ANY', '> ANY'),
    goal: t('Show `numemp`, `nombre`, `ventas` of employees whose `ventas` are higher than **any** employee in office 12 (higher than at least one of them). Sort by `numemp`.', 'Muestra `numemp`, `nombre`, `ventas` de los empleados cuyas `ventas` superan a **alguno** de la oficina 12 (al menos a uno). Ordena por `numemp`.'),
    lesson: {
      text: t('`x > ANY (list)` is true if x beats at least one value, so it\'s like `x > MIN(list)`. `SOME` means the same as `ANY`.', '`x > ANY (lista)` es cierto si x supera al menos a un valor, así que equivale a `x > MIN(lista)`. `SOME` significa lo mismo que `ANY`.'),
      example: 'SELECT nombre FROM empleados\nWHERE edad < ANY (SELECT edad FROM empleados WHERE oficina = 11);',
    },
    starter: 'SELECT numemp, nombre, ventas\nFROM empleados\nWHERE ventas > ANY ( )\nORDER BY numemp;',
    solution: 'SELECT numemp, nombre, ventas FROM empleados WHERE ventas > ANY (SELECT ventas FROM empleados WHERE oficina = 12) ORDER BY numemp ASC;',
    check: { type: 'rows', ordered: true },
    hints: [t('The list is the ventas of employees in office 12.', 'La lista son las ventas de los empleados de la oficina 12.'), t('(SELECT ventas FROM empleados WHERE oficina = 12)', '(SELECT ventas FROM empleados WHERE oficina = 12)')],
    win: t('> ANY = beats the smallest one.', '> ANY = supera al más pequeño.'),
  },
  {
    id: 'm22', island: 4, db: A, tables: ['productos'],
    title: t('Beat them all', 'Gánales a todos'),
    concept: t('> ALL', '> ALL'),
    goal: t("Show `idfab`, `idproducto`, `descripcion`, `precio` of products more expensive than **every** product made by 'bic'. Most expensive first.", "Muestra `idfab`, `idproducto`, `descripcion`, `precio` de los productos más caros que **todos** los del fabricante 'bic'. Los más caros primero."),
    lesson: {
      text: t('`x > ALL (list)` is true only if x beats every value, so it\'s like `x > MAX(list)`.', '`x > ALL (lista)` solo es cierto si x supera a todos los valores, así que equivale a `x > MAX(lista)`.'),
      example: 'SELECT nombre FROM empleados\nWHERE ventas > ALL (SELECT ventas FROM empleados WHERE oficina = 13);',
    },
    starter: 'SELECT idfab, idproducto, descripcion, precio\nFROM productos\nWHERE precio > ALL ( )\nORDER BY precio DESC;',
    solution: "SELECT idfab, idproducto, descripcion, precio FROM productos WHERE precio > ALL (SELECT precio FROM productos WHERE idfab = 'bic') ORDER BY precio DESC;",
    check: { type: 'rows', ordered: true },
    hints: [t("The list is the prices of products where idfab = 'bic'.", "La lista son los precios de los productos con idfab = 'bic'."), t("(SELECT precio FROM productos WHERE idfab = 'bic')", "(SELECT precio FROM productos WHERE idfab = 'bic')")],
    win: t('> ALL = beats the biggest one.', '> ALL = supera al más grande.'),
  },
  {
    id: 'm23', island: 4, db: A, tables: ['empleados'],
    title: t('Best in their office', 'Mejores en su oficina'),
    concept: t('Correlated subquery', 'Subconsulta correlacionada'),
    goal: t('Show `e.numemp`, `e.nombre`, `e.oficina`, `e.ventas` for employees who sold more than the average **of their own office**. Sort by `e.numemp`.', 'Muestra `e.numemp`, `e.nombre`, `e.oficina`, `e.ventas` de los empleados que vendieron más que la media **de su propia oficina**. Ordena por `e.numemp`.'),
    lesson: {
      text: t('A correlated subquery uses a column from the outer query (`e.oficina`), so it is re-run for every row: "the average of this person\'s office".', 'Una subconsulta correlacionada usa una columna de la consulta de fuera (`e.oficina`), así que se repite para cada fila: "la media de la oficina de esta persona".'),
      example: 'SELECT p.descripcion FROM productos p\nWHERE p.precio > (SELECT AVG(p2.precio) FROM productos p2\n                  WHERE p2.idfab = p.idfab);',
    },
    starter: 'SELECT e.numemp, e.nombre, e.oficina, e.ventas\nFROM empleados e\nWHERE e.ventas > (\n  SELECT AVG(e2.ventas)\n  FROM empleados e2\n  WHERE \n)\nORDER BY e.numemp;',
    solution: 'SELECT e.numemp, e.nombre, e.oficina, e.ventas FROM empleados e WHERE e.ventas > (SELECT AVG(e2.ventas) FROM empleados e2 WHERE e2.oficina = e.oficina) ORDER BY e.numemp ASC;',
    check: { type: 'rows', ordered: true },
    hints: [t('Inside, keep only colleagues from the same office as e.', 'Dentro, quédate solo con los compañeros de la misma oficina que e.'), t('WHERE e2.oficina = e.oficina', 'WHERE e2.oficina = e.oficina')],
    win: t('The link e2.oficina = e.oficina is what makes it "correlated".', 'El enlace e2.oficina = e.oficina es lo que la hace "correlacionada".'),
  },
  {
    id: 'm24', island: 4, db: A, tables: ['productos', 'pedidos'],
    title: t('Never sold', 'Nunca vendidos'),
    concept: t('NOT EXISTS', 'NOT EXISTS'),
    goal: t('Using `NOT EXISTS`, show `p.idfab`, `p.idproducto`, `p.descripcion` of products that never appear in `pedidos`. Sort by `idfab`, then `idproducto`.', 'Con `NOT EXISTS`, muestra `p.idfab`, `p.idproducto`, `p.descripcion` de los productos que nunca aparecen en `pedidos`. Ordena por `idfab` y luego `idproducto`.'),
    lesson: {
      text: t('`EXISTS (subquery)` is true if the subquery finds at least one row. Products have a 2-column key, so match **both** `idfab` and `idproducto`.', '`EXISTS (subconsulta)` es cierto si la subconsulta encuentra al menos una fila. Los productos tienen una clave de 2 columnas, así que compara **las dos**: `idfab` e `idproducto`.'),
      example: 'SELECT c.nombre FROM clientes c\nWHERE EXISTS (SELECT 1 FROM pedidos p WHERE p.numclie = c.numclie);',
    },
    starter: 'SELECT p.idfab, p.idproducto, p.descripcion\nFROM productos p\nWHERE NOT EXISTS (\n  SELECT 1 FROM pedidos ped\n  WHERE \n)\nORDER BY p.idfab, p.idproducto;',
    solution: 'SELECT p.idfab, p.idproducto, p.descripcion FROM productos p WHERE NOT EXISTS (SELECT 1 FROM pedidos ped WHERE ped.idfab = p.idfab AND ped.idproducto = p.idproducto) ORDER BY p.idfab ASC, p.idproducto ASC;',
    check: { type: 'rows', ordered: true },
    hints: [t('Match both key columns with AND.', 'Compara las dos columnas de la clave con AND.'), t('WHERE ped.idfab = p.idfab AND ped.idproducto = p.idproducto', 'WHERE ped.idfab = p.idfab AND ped.idproducto = p.idproducto')],
    win: t('Island cleared! NOT EXISTS has no NULL trap, so it is the safer choice for "never".', '¡Isla superada! NOT EXISTS no tiene la trampa del NULL; es la opción más segura para "nunca".'),
  },

  // ───────────── Island 5 · Index Summit ─────────────
  {
    id: 'm25', island: 5, db: A, tables: ['clientes', 'pedidos'],
    title: t('A summary view', 'Una vista resumen'),
    concept: t('CREATE OR REPLACE VIEW', 'CREATE OR REPLACE VIEW'),
    goal: t('Create the view `vista_resumen_clientes` with, for every client (even those with no orders): `numclie`, `nombre`, `total_pedidos`, `total_gastado` (0 if none) and `media_pedido` (rounded, 0 if none).', 'Crea la vista `vista_resumen_clientes` con, para cada cliente (incluso sin pedidos): `numclie`, `nombre`, `total_pedidos`, `total_gastado` (0 si no hay) y `media_pedido` (redondeada, 0 si no hay).'),
    lesson: {
      text: t('A view is a saved query you can use like a table. `COALESCE(x, 0)` turns NULL into 0, which is handy after a LEFT JOIN. Count `p.codigo`, not `*`, so clients with no orders get 0.', 'Una vista es una consulta guardada que se usa como una tabla. `COALESCE(x, 0)` convierte NULL en 0, muy útil tras un LEFT JOIN. Cuenta `p.codigo`, no `*`, para que los clientes sin pedidos den 0.'),
      example: 'CREATE OR REPLACE VIEW vista_mayores AS\nSELECT nombre, edad FROM empleados WHERE edad > 50;',
    },
    starter: 'CREATE OR REPLACE VIEW vista_resumen_clientes AS\nSELECT c.numclie, c.nombre,\n       COUNT(p.codigo) AS total_pedidos,\n       COALESCE(SUM(p.importe), 0) AS total_gastado,\n       ROUND(COALESCE(AVG(p.importe), 0), 2) AS media_pedido\nFROM clientes c\nLEFT JOIN pedidos p ON c.numclie = p.numclie\n;',
    solution: 'CREATE OR REPLACE VIEW vista_resumen_clientes AS SELECT c.numclie, c.nombre, COUNT(p.codigo) AS total_pedidos, COALESCE(SUM(p.importe), 0) AS total_gastado, ROUND(COALESCE(AVG(p.importe), 0), 2) AS media_pedido FROM clientes c LEFT JOIN pedidos p ON c.numclie = p.numclie GROUP BY c.numclie, c.nombre;',
    check: { type: 'state', verify: 'SELECT * FROM vista_resumen_clientes ORDER BY numclie' },
    linter: { allowDdl: true },
    hints: [t('The aggregates need a GROUP BY at the end.', 'Las funciones de agregado necesitan un GROUP BY al final.'), t('GROUP BY c.numclie, c.nombre', 'GROUP BY c.numclie, c.nombre')],
    win: t('Now anyone can just SELECT * FROM vista_resumen_clientes.', 'Ahora cualquiera puede hacer SELECT * FROM vista_resumen_clientes.'),
  },
  {
    id: 'm26', island: 5, db: A, tables: ['vista_representantes', 'empleados'],
    title: t('Change a view', 'Modifica una vista'),
    concept: t('ALTER VIEW', 'ALTER VIEW'),
    goal: t("The view `vista_representantes` already exists. Change it so it also shows `contrato`: columns `numemp`, `nombre`, `oficina`, `contrato`, `ventas` of employees whose `titulo` is 'Representante'.", "La vista `vista_representantes` ya existe. Modifícala para que muestre también `contrato`: columnas `numemp`, `nombre`, `oficina`, `contrato`, `ventas` de los empleados con `titulo` 'Representante'."),
    lesson: {
      text: t('`ALTER VIEW name AS new query` replaces the query behind an existing view. Anyone using the view sees the new columns right away.', '`ALTER VIEW nombre AS nueva consulta` sustituye la consulta de una vista existente. Quien use la vista verá las nuevas columnas al instante.'),
      example: 'ALTER VIEW vista_mayores AS\nSELECT nombre, edad, titulo FROM empleados WHERE edad > 50;',
    },
    starter: "ALTER VIEW vista_representantes AS\nSELECT numemp, nombre, oficina, ventas\nFROM empleados\nWHERE titulo = 'Representante';",
    solution: "ALTER VIEW vista_representantes AS SELECT numemp, nombre, oficina, contrato, ventas FROM empleados WHERE titulo = 'Representante';",
    check: { type: 'state', verify: 'SELECT * FROM vista_representantes ORDER BY numemp' },
    linter: { allowDdl: true },
    hints: [t('Add contrato to the column list, between oficina and ventas.', 'Añade contrato a la lista de columnas, entre oficina y ventas.'), t('SELECT numemp, nombre, oficina, contrato, ventas', 'SELECT numemp, nombre, oficina, contrato, ventas')],
    blank: {
      goal: t("The view `vista_representantes` already exists. Use `ALTER VIEW` so it shows the columns `numemp`, `nombre`, `oficina`, `contrato`, `ventas` (in that order) from `empleados` whose `titulo` is 'Representante'.", "La vista `vista_representantes` ya existe. Usa `ALTER VIEW` para que muestre las columnas `numemp`, `nombre`, `oficina`, `contrato`, `ventas` (en ese orden) de `empleados` cuyo `titulo` sea 'Representante'."),
      hints: [t('ALTER VIEW vista_representantes AS followed by a normal SELECT.', 'ALTER VIEW vista_representantes AS seguido de un SELECT normal.'), t("ALTER VIEW vista_representantes AS SELECT numemp, nombre, oficina, contrato, ventas FROM empleados WHERE titulo = 'Representante';", "ALTER VIEW vista_representantes AS SELECT numemp, nombre, oficina, contrato, ventas FROM empleados WHERE titulo = 'Representante';")],
    },
    win: t('CREATE OR REPLACE VIEW and ALTER VIEW both redefine a view.', 'CREATE OR REPLACE VIEW y ALTER VIEW sirven para redefinir una vista.'),
  },
  {
    id: 'm27', island: 5, db: A, tables: ['pedidos'],
    title: t('Build a fast lane', 'Construye un carril rápido'),
    concept: t('Composite covering index', 'Índice compuesto de cobertura'),
    goal: t("This query is slow because it reads the whole table:\n`SELECT numclie, importe FROM pedidos WHERE numemp = 105 AND fechapedido >= '2020-01-01'`\nCreate the index `idx_pedidos_emp_fecha` so it can be answered from the index alone.", "Esta consulta es lenta porque lee toda la tabla:\n`SELECT numclie, importe FROM pedidos WHERE numemp = 105 AND fechapedido >= '2020-01-01'`\nCrea el índice `idx_pedidos_emp_fecha` para que se pueda responder solo con el índice."),
    lesson: {
      text: t('Index column order matters (the left-prefix rule): put the `=` filter first, then the range filter (`>=`), then the columns you only read. When every needed column is in the index, it is a **covering** index and the table is never touched.', 'El orden de las columnas importa (regla del prefijo izquierdo): primero el filtro con `=`, luego el de rango (`>=`) y al final las columnas que solo se leen. Si todas las columnas necesarias están en el índice, es un índice **de cobertura** y la tabla ni se toca.'),
      example: 'CREATE INDEX idx_emp_oficina_edad\nON empleados (oficina, edad, nombre);',
    },
    starter: 'CREATE INDEX idx_pedidos_emp_fecha\nON pedidos ( );',
    solution: 'CREATE INDEX idx_pedidos_emp_fecha ON pedidos (numemp, fechapedido, numclie, importe);',
    check: { type: 'plan', query: "SELECT numclie, importe FROM pedidos WHERE numemp = 105 AND fechapedido >= '2020-01-01'", mustInclude: ['COVERING INDEX', 'numemp=? AND fechapedido>?'] },
    linter: { allowDdl: true, expectedIndexRule: { table: 'pedidos', leadingColumns: ['numemp', 'fechapedido'], requiredColumns: ['numclie', 'importe'] } },
    hints: [t('Filters first (numemp, then fechapedido), then the selected columns (numclie, importe).', 'Primero los filtros (numemp y luego fechapedido) y después las columnas seleccionadas (numclie, importe).'), t('ON pedidos (numemp, fechapedido, numclie, importe)', 'ON pedidos (numemp, fechapedido, numclie, importe)')],
    win: t('Your query now runs on the index alone: no table reads.', 'Tu consulta ahora va solo por el índice, sin leer la tabla.'),
  },
  {
    id: 'm28', island: 5, db: A, tables: ['pedidos'],
    title: t('Prove it with EXPLAIN', 'Demuéstralo con EXPLAIN'),
    concept: t('EXPLAIN', 'EXPLAIN'),
    goal: t("The index from the last level is in place. Put `EXPLAIN` in front of the slow query to check that MariaDB now uses it (`Using index`).", "El índice del nivel anterior ya existe. Pon `EXPLAIN` delante de la consulta lenta para comprobar que MariaDB ahora lo usa (`Using index`)."),
    lesson: {
      text: t('`EXPLAIN` shows **how** the database will run a query, without running it. `type: ALL` means a full table scan (slow); `ref` plus `Using index` means it used your covering index (fast).', '`EXPLAIN` muestra **cómo** ejecutará la base de datos una consulta, sin ejecutarla. `type: ALL` es un recorrido completo de la tabla (lento); `ref` con `Using index` significa que usa tu índice de cobertura (rápido).'),
      example: 'EXPLAIN SELECT nombre FROM empleados WHERE numemp = 101;',
    },
    setup: 'CREATE INDEX idx_pedidos_emp_fecha ON pedidos (numemp, fechapedido, numclie, importe);',
    starter: "SELECT numclie, importe\nFROM pedidos\nWHERE numemp = 105 AND fechapedido >= '2020-01-01';",
    solution: "EXPLAIN SELECT numclie, importe FROM pedidos WHERE numemp = 105 AND fechapedido >= '2020-01-01';",
    check: { type: 'explain', mustInclude: ['COVERING INDEX'], queryMust: [/\bpedidos\b/i, /\bnumemp\s*=\s*105\b/i] },
    hints: [t('Just add one word at the very start.', 'Solo añade una palabra al principio del todo.'), t('EXPLAIN SELECT numclie, importe ...', 'EXPLAIN SELECT numclie, importe ...')],
    blank: {
      goal: t("The index from the last level is in place. Write `EXPLAIN` followed by this query to check that MariaDB now uses it (`Using index`): `SELECT numclie, importe FROM pedidos WHERE numemp = 105 AND fechapedido >= '2020-01-01'`", "El índice del nivel anterior ya existe. Escribe `EXPLAIN` seguido de esta consulta para comprobar que MariaDB ahora lo usa (`Using index`): `SELECT numclie, importe FROM pedidos WHERE numemp = 105 AND fechapedido >= '2020-01-01'`"),
      hints: [t('EXPLAIN goes at the very start, before SELECT.', 'EXPLAIN va al principio del todo, antes del SELECT.'), t("EXPLAIN SELECT numclie, importe FROM pedidos WHERE numemp = 105 AND fechapedido >= '2020-01-01';", "EXPLAIN SELECT numclie, importe FROM pedidos WHERE numemp = 105 AND fechapedido >= '2020-01-01';")],
    },
    win: t('EXPLAIN is how you prove an index works.', 'EXPLAIN es la forma de demostrar que un índice funciona.'),
  },
  {
    id: 'm29', island: 5, db: E, tables: ['SUSCRIPCION'],
    title: t('Final summit index', 'El índice de la cumbre'),
    concept: t('Composite index on 2 columns', 'Índice compuesto de 2 columnas'),
    goal: t("In EMPRESA1, lookups like `WHERE id_empresa = 3 AND estado = 'ACTIVA'` scan all of `SUSCRIPCION`. Create `idx_suscripcion_empresa_estado` on `(id_empresa, estado)`.", "En EMPRESA1, las búsquedas como `WHERE id_empresa = 3 AND estado = 'ACTIVA'` recorren toda `SUSCRIPCION`. Crea `idx_suscripcion_empresa_estado` sobre `(id_empresa, estado)`."),
    lesson: {
      text: t('Index the columns you filter with `=`. Don\'t index a column with only 2 or 3 possible values on its own (low selectivity): it rarely helps and it slows down writes.', 'Indexa las columnas por las que filtras con `=`. No indexes por sí sola una columna con solo 2 o 3 valores posibles (poca selectividad): casi nunca ayuda y frena las escrituras.'),
      example: 'CREATE INDEX idx_usuario_empresa ON USUARIO (id_empresa);',
    },
    starter: 'CREATE INDEX idx_suscripcion_empresa_estado\nON SUSCRIPCION ( );',
    solution: 'CREATE INDEX idx_suscripcion_empresa_estado ON SUSCRIPCION (id_empresa, estado);',
    check: { type: 'plan', query: "SELECT id, plan FROM SUSCRIPCION WHERE id_empresa = 3 AND estado = 'ACTIVA'", mustInclude: ['id_empresa=? AND estado=?'] },
    linter: { allowDdl: true, expectedIndexRule: { table: 'SUSCRIPCION', leadingColumns: ['id_empresa', 'estado'], requiredColumns: ['id_empresa', 'estado'] } },
    hints: [t('List the two filter columns in the brackets.', 'Escribe las dos columnas de filtro entre los paréntesis.'), t('ON SUSCRIPCION (id_empresa, estado)', 'ON SUSCRIPCION (id_empresa, estado)')],
    win: t('Summit reached! You have covered the whole exam syllabus.', '¡Cumbre alcanzada! Has cubierto todo el temario del examen.'),
  },
];

export interface QuizQuestion {
  q: L;
  code?: string;
  options: L[];
  answer: number;
  why: L;
}

export const QUIZZES: Record<number, QuizQuestion[]> = {
  1: [
    {
      q: t('Which one finds employees with no office?', '¿Cuál encuentra empleados sin oficina?'),
      options: [t('WHERE oficina = NULL', 'WHERE oficina = NULL'), t('WHERE oficina IS NULL', 'WHERE oficina IS NULL'), t("WHERE oficina = ''", "WHERE oficina = ''")],
      answer: 1,
      why: t('Nothing equals NULL, so only IS NULL works.', 'Nada es igual a NULL, así que solo funciona IS NULL.'),
    },
    {
      q: t('What does LIMIT 2, 5 return?', '¿Qué devuelve LIMIT 2, 5?'),
      options: [t('Rows 2 to 5', 'Las filas 2 a 5'), t('Skips 2 rows, then returns 5', 'Salta 2 filas y devuelve 5'), t('Skips 5 rows, then returns 2', 'Salta 5 filas y devuelve 2')],
      answer: 1,
      why: t('In LIMIT offset, count the first number is how many to skip.', 'En LIMIT desplazamiento, cantidad, el primer número es cuántas saltar.'),
    },
    {
      q: t('In what order does MariaDB apply NOT, AND, OR?', '¿En qué orden aplica MariaDB NOT, AND, OR?'),
      options: [t('NOT, then AND, then OR', 'NOT, luego AND, luego OR'), t('AND, then OR, then NOT', 'AND, luego OR, luego NOT'), t('Left to right, as written', 'De izquierda a derecha, como se escriben')],
      answer: 0,
      why: t('NOT binds tightest, then AND, then OR. Use brackets when mixing AND and OR.', 'NOT va primero, luego AND y al final OR. Usa paréntesis al mezclar AND y OR.'),
    },
  ],
  2: [
    {
      q: t('What is the logical order a SELECT is processed in?', '¿En qué orden lógico se procesa un SELECT?'),
      options: [t('SELECT → FROM → WHERE → GROUP BY', 'SELECT → FROM → WHERE → GROUP BY'), t('FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY', 'FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY'), t('FROM → HAVING → WHERE → SELECT', 'FROM → HAVING → WHERE → SELECT')],
      answer: 1,
      why: t('That is why WHERE can\'t use SELECT aliases, but ORDER BY can.', 'Por eso WHERE no puede usar los alias del SELECT, pero ORDER BY sí.'),
    },
    {
      q: t('You need groups whose total is over 1000. Where does SUM(importe) > 1000 go?', 'Quieres los grupos cuyo total supera 1000. ¿Dónde va SUM(importe) > 1000?'),
      options: [t('In WHERE', 'En el WHERE'), t('In HAVING', 'En el HAVING'), t('In ON', 'En el ON')],
      answer: 1,
      why: t('HAVING filters groups after GROUP BY. WHERE only sees single rows.', 'HAVING filtra grupos después del GROUP BY. WHERE solo ve filas sueltas.'),
    },
    {
      q: t('MariaDB has no FULL OUTER JOIN. How do you get one?', 'MariaDB no tiene FULL OUTER JOIN. ¿Cómo se consigue?'),
      options: [t('CROSS JOIN', 'CROSS JOIN'), t('LEFT JOIN ... UNION ... RIGHT JOIN', 'LEFT JOIN ... UNION ... RIGHT JOIN'), t('A self-join', 'Un auto-join')],
      answer: 1,
      why: t('UNION combines both sides and removes duplicates.', 'UNION combina ambos lados y elimina duplicados.'),
    },
  ],
  3: [
    {
      q: t('What happens with UPDATE productos SET precio = 0; (no WHERE)?', '¿Qué pasa con UPDATE productos SET precio = 0; (sin WHERE)?'),
      options: [t('Error: WHERE is required', 'Error: WHERE es obligatorio'), t('Every product gets price 0', 'Todos los productos pasan a precio 0'), t('Nothing changes', 'No cambia nada')],
      answer: 1,
      why: t('No WHERE means every row. Always double-check before UPDATE or DELETE.', 'Sin WHERE se aplica a todas las filas. Revisa siempre antes de un UPDATE o DELETE.'),
    },
    {
      q: t('The subquery returns (11, 12, NULL). How many rows does x NOT IN (...) match?', 'La subconsulta devuelve (11, 12, NULL). ¿Cuántas filas cumple x NOT IN (...)?'),
      options: [t('All rows except 11 and 12', 'Todas menos 11 y 12'), t('None', 'Ninguna'), t('Only NULL rows', 'Solo las NULL')],
      answer: 1,
      why: t('x <> NULL is unknown, so the whole NOT IN is never true. Filter NULLs out.', 'x <> NULL es desconocido, así que el NOT IN nunca es cierto. Quita los NULL.'),
    },
    {
      q: t('How is REPLACE INTO different from INSERT INTO?', '¿En qué se diferencia REPLACE INTO de INSERT INTO?'),
      options: [t('It overwrites a row with the same primary key instead of failing', 'Sobrescribe una fila con la misma clave primaria en lugar de fallar'), t('It only updates, never inserts', 'Solo actualiza, nunca inserta'), t('It deletes the whole table first', 'Primero borra toda la tabla')],
      answer: 0,
      why: t('New keys are inserted; existing keys are replaced.', 'Las claves nuevas se insertan; las existentes se sustituyen.'),
    },
  ],
  4: [
    {
      q: t('x > ANY (list) is the same as…', 'x > ANY (lista) equivale a…'),
      options: [t('x > MAX(list)', 'x > MAX(lista)'), t('x > MIN(list)', 'x > MIN(lista)'), t('x > AVG(list)', 'x > AVG(lista)')],
      answer: 1,
      why: t('Beating at least one means beating the smallest.', 'Superar al menos a uno es superar al más pequeño.'),
    },
    {
      q: t('Which is safest for "products never ordered"?', '¿Qué es más seguro para "productos nunca pedidos"?'),
      options: [t('NOT IN without a NULL filter', 'NOT IN sin filtrar NULL'), t('NOT EXISTS with a correlated match', 'NOT EXISTS con una condición correlacionada'), t('= (subquery)', '= (subconsulta)')],
      answer: 1,
      why: t('NOT EXISTS handles NULLs and multi-column keys and stops at the first match.', 'NOT EXISTS gestiona los NULL y las claves de varias columnas, y se detiene en la primera coincidencia.'),
    },
    {
      q: t('What makes a subquery "correlated"?', '¿Qué hace que una subconsulta sea "correlacionada"?'),
      code: 'WHERE e.ventas > (SELECT AVG(e2.ventas)\n  FROM empleados e2 WHERE e2.oficina = e.oficina)',
      options: [t('It uses AVG', 'Usa AVG'), t('It refers to e.oficina from the outer query', 'Hace referencia a e.oficina de la consulta de fuera'), t('It is in brackets', 'Va entre paréntesis')],
      answer: 1,
      why: t('Referencing the outer row makes it re-run for every row.', 'Al referirse a la fila de fuera, se repite para cada fila.'),
    },
  ],
  5: [
    {
      q: t('An index on (numemp, fechapedido). Which filter can use it?', 'Índice sobre (numemp, fechapedido). ¿Qué filtro puede usarlo?'),
      options: [t("WHERE fechapedido = '2021-01-01'", "WHERE fechapedido = '2021-01-01'"), t('WHERE numemp = 105', 'WHERE numemp = 105'), t('Neither', 'Ninguno')],
      answer: 1,
      why: t('Left-prefix rule: the index is usable from its first column onwards.', 'Regla del prefijo izquierdo: el índice se usa empezando por su primera columna.'),
    },
    {
      q: t('Should you index a column with only two values (sí/no)?', '¿Conviene indexar una columna con solo dos valores (sí/no)?'),
      options: [t('Yes, always index everything', 'Sí, hay que indexarlo todo'), t('No, low selectivity barely helps and slows writes', 'No, la baja selectividad apenas ayuda y frena las escrituras'), t('Only inside a view', 'Solo dentro de una vista')],
      answer: 1,
      why: t('The optimiser will still prefer a full scan (type: ALL).', 'El optimizador seguirá prefiriendo un recorrido completo (type: ALL).'),
    },
    {
      q: t('In EXPLAIN output, what does "Using index" mean?', 'En la salida de EXPLAIN, ¿qué significa "Using index"?'),
      options: [t('The query was answered from the index alone (covering)', 'La consulta se respondió solo con el índice (cobertura)'), t('The index is being rebuilt', 'El índice se está reconstruyendo'), t('A full table scan happened', 'Se hizo un recorrido completo de la tabla')],
      answer: 0,
      why: t('Every column needed was inside the index, so no table reads.', 'Todas las columnas necesarias estaban en el índice, así que no se lee la tabla.'),
    },
  ],
};
