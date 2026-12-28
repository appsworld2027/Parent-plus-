// The whole suite again, with V6.6 under every database test: V66_LOG=<file> npx vitest run -c testing/v6/p342/vitest.with-v66.mts
import { fileURLToPath } from 'node:url';
import { mergeConfig } from 'vitest/config';
import base from '../../../vitest.config.mts';
const stand = fileURLToPath(new URL('./pglite-with-v66.ts', import.meta.url)), projects = (base as { test: { projects: object[] } }).test.projects;
const alias = [{ find: /^@electric-sql\/pglite$/, replacement: stand }];
export default { ...mergeConfig(base, {}), root: fileURLToPath(new URL('../../..', import.meta.url)), test: { ...(base as { test: object }).test, projects: projects.map(p => ({ ...p, resolve: { alias } })) } };
