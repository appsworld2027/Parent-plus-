// A line that comes or goes at the top of a screen pushes the buttons to where another one was: a finger already on its way to "Edit" then lands on "Approve and send" (P284).
// Where a tap reaches a parent, it counts only once everything has stood still for half a second.
import { useLayoutEffect, useRef } from 'react';

const STANDS_MS = 500;
let moving: ReturnType<typeof setTimeout> | undefined;
export const justMoved = (): boolean => moving !== undefined;
/** `what`: names what is drawn above. The first drawing moves nothing. */
export function useMoves(what: string): void {
  const was = useRef(what);
  useLayoutEffect(() => { if (was.current === what) return; was.current = what; clearTimeout(moving); moving = setTimeout(() => { moving = undefined; }, STANDS_MS); }, [what]);
}
