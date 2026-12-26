import { defineConfig } from 'vitest/config';
const include = ['tests/**/*.test.ts', 'testing/v4/**/*.test.ts'], exclude = ['**/node_modules/**', 'testing/v4/launch/**'];
/** Files that mostly calculate. In a context of its own each use of Math, Date or Array is slower (twice the time for the first two), so these keep a process of their own. */
export const CALCULATING = ['tests/v6-right-lesson.test.ts', 'tests/v4plus/studio-g1-sweep.test.ts', 'tests/curriculum/skill-needs-kit.test.ts', 'tests/curriculum/sport-order.test.ts', 'tests/v6-feedback-course.test.ts'];
// hookTimeout/testTimeout: disposable-Postgres (PGlite) suites need more than the 10s default to start when the machine is busy (agents, CI). Timeouts only; no test is skipped or weakened.
// vmForks: each file in a context of its own inside a few long-lived processes. A new process and a freshly compiled PGlite for each file took some 40% of the time of a database test (26 Dec 2026).
// A worker that holds too much memory is replaced. Together the two projects are every file, once (tests/fresh-process.test.ts).
export default defineConfig({ test: {
  maxWorkers: 1, fileParallelism: false, hookTimeout: 120000, testTimeout: 60000, vmMemoryLimit: '1500MB', setupFiles: ['tests/support/freshProcess.ts'],
  projects: [
    { extends: true, test: { name: 'calculating', pool: 'forks', include: CALCULATING, exclude, sequence: { groupOrder: 0 } } },
    { extends: true, test: { name: 'unit', pool: 'vmForks', include, exclude: [...exclude, ...CALCULATING], sequence: { groupOrder: 0 } } },
  ],
} });
