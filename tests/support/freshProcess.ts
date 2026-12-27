import { afterAll } from 'vitest';
// Setup of both test suites. The files run in a few worker processes, each file in a context of its own (pool vmForks: no new process and no new compiling of the database engine for each of 1,100 files).
// What a context cannot keep apart is the process: so every file starts with the variables and the folder that the worker began with, and what it left waiting ends with it.
type Start = { env: Record<string, string | undefined>; cwd: string };
const KEY = Symbol.for('parentplus.tests.start'), kept = process as unknown as Record<symbol, Start | undefined>;
export function freshProcess() {
  const start = (kept[KEY] ??= { env: { ...process.env }, cwd: process.cwd() });
  for (const k of Object.keys(process.env)) if (!(k in start.env) && !k.startsWith('VITEST')) delete process.env[k];
  for (const [k, v] of Object.entries(start.env)) if (!k.startsWith('VITEST') && process.env[k] !== v) process.env[k] = v;
  if (process.cwd() !== start.cwd) process.chdir(start.cwd);
  delete (process as unknown as Record<string, unknown>).__pw_initiator__; // Playwright refuses to be loaded twice in one process; here each file has its own copy (QA-DEF-15015)
}
freshProcess();

/** With a process of its own, a file's timers died with it. In a shared one the 40-second limit of a handler (AbortSignal.timeout) went off in the middle of another file, in a context that was gone.
 *  So every timer a file starts is stopped when the file is done. Errors are not touched: one thrown while its own file runs still fails the run. */
export function timersEndWithTheFile(): () => void {
  const g = globalThis as any, open = new Set<() => void>(), signals = AbortSignal, nativeLimit = signals.timeout; let over = false;
  const start = g.setTimeout, stop = g.clearTimeout; // the real ones, also while a test uses pretended time
  const follow = (name: string, end: string, once: boolean) => {
    const real = g[name], cancel = g[end]; if (typeof real !== 'function') return;
    const made = function (this: unknown, run: unknown, ...rest: unknown[]) {
      let forget = () => {}; const handle = real.call(this, typeof run === 'function' ? function (this: unknown, ...args: unknown[]) { if (once) forget(); return (run as (...a: unknown[]) => unknown).apply(this, args); } : run, ...rest);
      const drop = () => cancel(handle); forget = () => { open.delete(drop); }; if (over) drop(); else open.add(drop); return handle;
    };
    Object.defineProperties(made, Object.getOwnPropertyDescriptors(real)); g[name] = made;
  };
  follow('setTimeout', 'clearTimeout', true); follow('setInterval', 'clearInterval', false); follow('setImmediate', 'clearImmediate', true);
  signals.timeout = ms => {
    const c = new AbortController(), t = start(() => c.abort(new DOMException('The operation was aborted due to timeout', 'TimeoutError')), ms), drop = () => stop(t); t?.unref?.();
    if (over) drop(); else open.add(drop); return c.signal;
  };
  return () => { over = true; for (const drop of open) drop(); open.clear(); signals.timeout = nativeLimit; };
}
afterAll(timersEndWithTheFile()); // registered first, so it runs last
