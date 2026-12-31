import { defineConfig } from 'vitest/config';
const include = ['tests/**/*.test.ts', 'testing/v4/**/*.test.ts'], exclude = ['**/node_modules/**', 'testing/v4/launch/**'];
/** Files that mostly calculate, and every file that measures how fast our own code is. In a context of its own each use of Math, Date or Array is slower (twice the time for the first two),
 *  so these keep a process of their own; a time limit then judges the code and not the way the tests run. tests/fresh-process.test.ts finds a file that is missing here. */
export const CALCULATING = ['tests/v6-right-lesson.test.ts', 'tests/v4plus/studio-g1-sweep.test.ts', 'tests/curriculum/skill-needs-kit.test.ts', 'tests/curriculum/sport-order.test.ts', 'tests/v6-feedback-course.test.ts',
  'tests/v4plus/perf-budget.test.ts', 'tests/v4plus/g4-today-perf.test.ts', 'tests/v4plus/faq.test.ts', 'tests/spotlight.test.ts', 'tests/v6-week-sentences.test.ts', 'tests/v6-week-reading.test.ts', 'tests/class-share.test.ts',
  'tests/overdue-rows.test.ts', 'tests/week-read-function.test.ts', 'tests/names-ask.test.ts', 'tests/voice-lab/feedback-versions.test.ts', 'tests/voice-lab/feedback-joined.test.ts', 'tests/class-listener/summary/rules.test.ts', 'testing/v4/unit/onboarding/ONB-S12-S17-invite-parser.test.ts'];
// hookTimeout/testTimeout: disposable-Postgres (PGlite) suites need more than the 10s default to start when the machine is busy (agents, CI). Timeouts only; no test is skipped or weakened.
// vmForks: each file in a context of its own inside a few long-lived processes. A new process and a freshly compiled PGlite for each file took some 40% of the time of a database test (26 Dec 2026).
// A worker that holds too much memory is replaced. Together the two projects are every file, once (tests/fresh-process.test.ts).
/** A single screen in a test has all words at hand; the real app gets them with its parts (tests/support/allWords.ts). */
export const ALL_WORDS = { './arrived': new URL('./tests/support/allWords.ts', import.meta.url).pathname };
export default defineConfig({ resolve: { alias: ALL_WORDS }, test: {
  maxWorkers: 1, fileParallelism: false, hookTimeout: 120000, testTimeout: 60000, vmMemoryLimit: '1500MB', setupFiles: ['tests/support/freshProcess.ts'],
  projects: [
    { extends: true, test: { name: 'calculating', pool: 'forks', include: CALCULATING, exclude, sequence: { groupOrder: 0 } } },
    { extends: true, test: { name: 'unit', pool: 'vmForks', include, exclude: [...exclude, ...CALCULATING], sequence: { groupOrder: 0 } } },
  ],
} });
