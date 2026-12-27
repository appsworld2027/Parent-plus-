// What a coach or a parent reads holds no word of our own work: decision numbers, database steps, defect numbers (QA-DEF-14615).
import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
const dir = 'src/library/data/copy', files = [`${dir}/app.en.json`, ...readdirSync(`${dir}/lanes`).map(f => `${dir}/lanes/${f}`)];
const INTERNAL = /\bD-\d+\b|\bDEBT-|QA-DEF|\bV6-[A-Z]|\bupdate ?\d{3}\b|\bmigration\b|\bRPC\b|\bSupabase\b|\bdatabase\b/i;
it('no wording of the library speaks of our own work', () => {
  const strings = (v: unknown, at: string): [string, string][] => (typeof v === 'string' ? [[at, v]] : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => strings(x, `${at} ${k}`)) : []);
  const all = files.flatMap(f => strings(JSON.parse(readFileSync(f, 'utf8')), f)); expect(all.length).toBeGreaterThan(1000);
  expect(all.filter(([, said]) => INTERNAL.test(said))).toEqual([]);
});
it('nor does a line written in the code', () => {
  const sources = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(f => /\.tsx?$/.test(f)).map(f => `src/${f}`); expect(sources.length).toBeGreaterThan(300);
  const code = (f: string) => readFileSync(f, 'utf8').split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).map(l => l.replace(/\s\/\/ .*$/, '')).join('\n');
  expect(sources.filter(f => /security update|shared database|database update|coding partner|setup script/i.test(code(f)))).toEqual([]);
});
