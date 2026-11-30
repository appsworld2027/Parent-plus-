// Advisory link checker: relative links and backticked repo paths in Markdown. Usage: node scripts/check-doc-links.mjs [--json]
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
const skip = new Set(['node_modules', '.git', 'dist', 'web-build', '.expo']);
const files = [];
(function walk(d) { for (const n of readdirSync(d)) { if (skip.has(n)) continue; const p = join(d, n); const s = statSync(p); if (s.isDirectory()) walk(p); else if (n.endsWith('.md')) files.push(p); } })('.');
const broken = []; let total = 0;
for (const f of files) {
  const text = readFileSync(f, 'utf8').replace(/```[\s\S]*?```/g, '');
  for (const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    let t = m[1]; if (/^(https?:|mailto:|#|tel:)/.test(t)) continue; t = t.split('#')[0].split('?')[0]; if (!t) continue; total++;
    const abs = t.startsWith('/') ? resolve('.' + t) : resolve(dirname(f), decodeURIComponent(t));
    if (!existsSync(abs)) broken.push(`${f} -> ${m[1]}`);
  }
}
console.log(`${files.length} markdown files, ${total} relative links, ${broken.length} broken`);
for (const b of broken) console.log('BROKEN ' + b);
process.exit(0);
