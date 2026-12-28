import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)), tree = process.env.TREE!, words = `${tree}/tests/support/allWords.ts`; // the app gets its words with its parts; a probe has them all at hand, as the app's own tests do
export default { root: tree, server: { fs: { strict: false } }, resolve: { alias: [{ find: /^@tree/, replacement: tree }, ...(existsSync(words) ? [{ find: './arrived', replacement: words }] : [])] }, test: { include: [`${here}*.probe.ts`], pool: 'forks', testTimeout: 120000, hookTimeout: 120000, dir: here } };
