// Two files, one after the other in one worker, with the settings of the unit suite: does something the first one started reach the second? Run by tests/fresh-process.test.ts.
import { defineConfig } from 'vitest/config';
import unit from '../../../vitest.config.mts';
const base = (unit as any).test, shared = base.projects.find((p: any) => p.test.pool === 'vmForks').test;
export default defineConfig({ root: new URL('../../..', import.meta.url).pathname, test: { pool: shared.pool, setupFiles: process.env.LATE_TIMERS_RED ? [] : base.setupFiles, maxWorkers: 1, fileParallelism: false, include: ['tests/fixtures/late-timers/*.fixture.ts'], sequence: { sequencer: class { sort(f: any[]) { return [...f].sort((a, b) => a.moduleId.localeCompare(b.moduleId)); } shard(f: any[]) { return f; } } as any } } });
