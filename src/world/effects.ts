import type { Level } from '../game/levels';

/** What solving a terminal does to the world. */
export type Effect = 'reveal' | 'bridge' | 'raise' | 'clear' | 'gate';

/** First SQL keyword of a statement, skipping whitespace and `--` comments. Two words for CREATE. */
export function firstKeyword(sql: string): string {
  const words = sql
    .replace(/--[^\n]*/g, ' ')
    .trim()
    .split(/\s+/)
    .map((w) => w.toUpperCase());
  return words[0] === 'CREATE' ? `CREATE ${words[1] ?? ''}`.trim() : words[0] ?? '';
}

export function effectFor(level: Level): Effect {
  switch (firstKeyword(level.solution)) {
    case 'SELECT':
      return 'reveal';
    case 'INSERT':
    case 'REPLACE':
    case 'CREATE TABLE':
      return 'bridge';
    case 'UPDATE':
      return 'raise';
    case 'DELETE':
      return 'clear';
    default:
      return 'gate';
  }
}
