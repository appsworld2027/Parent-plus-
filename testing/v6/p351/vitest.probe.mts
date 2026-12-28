import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)), tree = process.env.TREE!;
export default { root: tree, server: { fs: { strict: false } }, resolve: { alias: [{ find: /^@tree/, replacement: tree }] }, test: { include: [`${here}*.probe.ts`], pool: 'forks', testTimeout: 120000, hookTimeout: 120000, dir: here } };
