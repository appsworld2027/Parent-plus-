import { appendFileSync } from 'node:fs';
import { it } from 'vitest';
const late = (what: string) => appendFileSync(process.env.LATE_TIMERS_OUT!, `${what}\n`);
it('starts timers and does not wait for them, as a handler does with its time limit', () => {
  setTimeout(() => late('timeout'), 1500); setInterval(() => late('interval'), 1500);
  AbortSignal.timeout(1500).addEventListener('abort', () => { late('signal'); throw new DOMException('timeout', 'TimeoutError'); });
});
