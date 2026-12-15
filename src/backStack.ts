import { useEffect, useRef } from 'react';

/**
 * Who handles the phone's Back button. Screens and open modals push a handler;
 * the newest one wins, so a modal closes before its screen goes back.
 */
type Handler = { run: () => void };
const stack: Handler[] = [];

/** Register a handler; returns a function that removes it (safe to call twice). */
export function pushBack(run: () => void): () => void {
  const h: Handler = { run };
  stack.push(h);
  return () => {
    const i = stack.indexOf(h);
    if (i >= 0) stack.splice(i, 1);
  };
}

/** Run the newest handler; false when nothing is listening (the app may exit). */
export function handleBack(): boolean {
  const h = stack[stack.length - 1];
  if (!h) return false;
  h.run();
  return true;
}

/** Test helper. */
export function _clearBackStack() {
  stack.length = 0;
}

/** Handle Back while `active`; always calls the latest `handler`. */
export function useBack(handler: () => void, active = true): void {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!active) return;
    return pushBack(() => ref.current());
  }, [active]);
}
