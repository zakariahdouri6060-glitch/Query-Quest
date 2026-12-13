/** What a terminal remembers between openings within one stage visit. */
export interface TerminalVisit {
  /** Hint steps already revealed (and paid for). */
  hints: number;
  /** When the terminal was first opened; the Hard timer counts from here. */
  startedAt: number;
}

export type TerminalMemory = Record<string, TerminalVisit>;

/** Returns the visit for `levelId`, creating it on the first opening. */
export function openVisit(mem: TerminalMemory, levelId: string, now: number): [TerminalMemory, TerminalVisit] {
  const existing = mem[levelId];
  if (existing) return [mem, existing];
  const visit = { hints: 0, startedAt: now };
  return [{ ...mem, [levelId]: visit }, visit];
}

/** Records revealed hints; a revealed hint stays revealed. */
export function withHints(mem: TerminalMemory, levelId: string, hints: number): TerminalMemory {
  const visit = mem[levelId];
  if (!visit || hints <= visit.hints) return mem;
  return { ...mem, [levelId]: { ...visit, hints } };
}
