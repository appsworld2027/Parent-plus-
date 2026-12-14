// The L5 candidates in apply order (W3.0, transport-safe split, P125 14 Dec): 1825 parts 01..NN, then 1826 a, b, then 1827.
import { readdirSync } from 'node:fs';
export function l5Candidates(): string[] {
  const all = readdirSync('supabase/candidates').filter(f => /^20261214182[5-7]_/.test(f) && f.endsWith('.sql')).sort();
  return all.map(f => f.replace(/\.sql$/, ''));
}
