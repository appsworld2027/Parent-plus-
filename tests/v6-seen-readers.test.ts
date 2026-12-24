// When the connection returns, every "from before" mark is taken away (src/v6/shell/seen.ts). So whoever marks something must read it again then, or old content stands there without a word.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []));
/** Reads through another reader that does: why it needs none of its own. */
const THROUGH: Record<string, string> = { 'src/v6/growth/Fees.tsx': 'useRead(' };
/** Every `seen.read` or `seen.missed` stands in a hook or component (a top-level function) that asks `useReturned()`, or in a helper that only such functions call. */
const forgets = (text: string) => {
  const parts = text.split(/\n(?=(?:export )?(?:default )?(?:async )?(?:function|const) )/), marks = (p: string) => /\bseen\.(read|missed)\(/.test(p), reads = (p: string) => /\buseReturned\(\)/.test(p), name = (p: string) => /(?:function|const) (\w+)/.exec(p)?.[1] ?? '?';
  return parts.filter(p => marks(p) && !reads(p)).filter(p => { const callers = parts.filter(q => q !== p && new RegExp(`\\b${name(p)}\\(`).test(q)); return !callers.length || callers.some(q => !reads(q)); }).map(name);
};
it.each(files('src').map(f => [f, readFileSync(f, 'utf8')] as const).filter(([f, text]) => !f.includes('shell/seen') && /\bseen\.(read|missed)\(/.test(text)))('%s reads again when the connection returns', (file, text) => {
  if (THROUGH[file]) expect(text).toContain(THROUGH[file]); else expect(forgets(text)).toEqual([]);
});
it('a new reader that forgets it is found', () => {
  expect(forgets("import x;\nexport function useNew() {\n  useEffect(() => { seen.read('a', load); }, []);\n}")).toEqual(['useNew']);
  expect(forgets("const get = () => seen.read('a', load);\nexport function useGood() { const r = useReturned(); get(); }\nexport function useBad() { get(); }")).toEqual(['get']);
  expect(forgets("const get = () => seen.read('a', load);\nexport function useGood() { const r = useReturned(); get(); }")).toEqual([]);
});
