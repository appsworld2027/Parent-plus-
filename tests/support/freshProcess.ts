// Setup of both test suites. The files run in a few worker processes, each file in a context of its own (pool vmForks: no new process and no new compiling of the database engine for each of 1,100 files).
// What a context cannot keep apart is the process: so every file starts with the variables and the folder that the worker began with.
type Start = { env: Record<string, string | undefined>; cwd: string };
const KEY = Symbol.for('parentplus.tests.start'), kept = process as unknown as Record<symbol, Start | undefined>;
export function freshProcess() {
  const start = (kept[KEY] ??= { env: { ...process.env }, cwd: process.cwd() });
  for (const k of Object.keys(process.env)) if (!(k in start.env) && !k.startsWith('VITEST')) delete process.env[k];
  for (const [k, v] of Object.entries(start.env)) if (!k.startsWith('VITEST') && process.env[k] !== v) process.env[k] = v;
  if (process.cwd() !== start.cwd) process.chdir(start.cwd);
}
freshProcess();
