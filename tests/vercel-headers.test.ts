// QA-DEF-2803: the preview refuses framing and sends a referrer policy.
// QA-DEF-2903: hashed static assets (Expo JS bundles, fonts and images) are cacheable for a year.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
type Rule = { source: string; headers: { key: string; value: string }[] };
const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')) as { headers?: Rule[]; rewrites?: unknown[] };
const header = (source: string, key: string) => config.headers?.find(r => r.source === source)?.headers.find(h => h.key.toLowerCase() === key.toLowerCase())?.value;

describe('vercel.json headers', () => {
  it('QA-DEF-2803: every response refuses framing and sets a referrer policy', () => {
    expect(header('/(.*)', 'X-Frame-Options')).toBe('DENY');
    expect(header('/(.*)', 'Content-Security-Policy')).toBe("frame-ancestors 'none'");
    expect(header('/(.*)', 'Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(header('/(.*)', 'X-Content-Type-Options')).toBe('nosniff');
  });
  it('QA-DEF-2903: hashed JS bundles and assets are immutable for a year', () => {
    for (const source of ['/_expo/static/(.*)', '/assets/(.*)']) expect(header(source, 'Cache-Control')).toBe('public, max-age=31536000, immutable');
  });
  it('S3: the founders\' /admin page runs only its own script and talks only to our database', () => {
    const { supabaseUrl } = JSON.parse(readFileSync(new URL('../config/public-client.json', import.meta.url), 'utf8'));
    expect(header('/admin(.*)', 'Content-Security-Policy')).toBe(`default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self'; connect-src 'self' ${supabaseUrl}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`);
    const at = (s: string) => config.headers!.findIndex(r => r.source === s); expect(at('/admin(.*)')).toBeGreaterThan(at('/(.*)'));   // the later rule wins
    expect(readFileSync(new URL('../public/admin/index.html', import.meta.url), 'utf8')).not.toMatch(/<script(?![^>]*src="\/admin\/)| on\w+=/);
  });
  it('VL-H-09: only the Voice lab page may run WebAssembly, play sound and fetch a model; its worker reaches no address; every other Admin page keeps its rule', () => {
    const { supabaseUrl } = JSON.parse(readFileSync(new URL('../config/public-client.json', import.meta.url), 'utf8')), at = (s: string) => config.headers!.findIndex(r => r.source === s);
    expect(header('/admin/voice.html', 'Content-Security-Policy')).toBe(`default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src 'self'; media-src blob:; worker-src 'self'; connect-src 'self' ${supabaseUrl} https://huggingface.co https://*.hf.co; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`);
    expect(header('/admin/voice/worker.js', 'Content-Security-Policy')).toBe("default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
    for (const source of ['/admin/voice.html', '/admin/voice/worker.js']) expect(at(source), source).toBeGreaterThan(at('/admin(.*)')); // the later rule wins
    expect(config.headers!.filter(r => r.headers.some(h => /wasm-unsafe-eval|hf\.co|blob:/.test(h.value))).map(r => r.source)).toEqual(['/admin/voice.html', '/admin/voice/worker.js']);
    expect(readFileSync(new URL('../public/admin/voice.html', import.meta.url), 'utf8')).not.toMatch(/<script(?![^>]*src="\/admin\/)| on\w+=/);
  });
  it('keeps the single-page rewrite', () => { expect(config.rewrites).toEqual([{ source: '/c/:ref([A-Za-z0-9-]+)', destination: '/api/coach-head?ref=:ref' }, { source: '/open', destination: '/open.html' }, { source: '/((?!_expo/|assets/|.*\\.(?:ttf|otf|woff2?|eot)$).*)', destination: '/index.html' }]); }); // 8.14: the coach-page head function comes first, then the FB16 deep link page /open; the single-page catch-all stays last
  it('QA-DEF-1101: a part of a version that is gone is not there, never the page under its name: that answer would be kept for a year', () => {
    const page = new RegExp(`^${(config.rewrites as { source: string }[]).at(-1)!.source}$`);
    for (const path of ['/', '/parent', '/coach/signup', '/library/x', '/assetsx']) expect(page.test(path), path).toBe(true);
    for (const path of ['/_expo/static/js/web/index-0123.js', '/assets/assets/fonts/x.ttf']) expect(page.test(path), path).toBe(false);
  });
  it('QA-DEF-15043: no font address answers with the page; an address that only sounds like one still does', () => {
    const page = new RegExp(`^${(config.rewrites as { source: string }[]).at(-1)!.source}$`);
    for (const path of ['/x.ttf', '/fonts/KaTeX_Main-Regular.woff2', '/parent/a.woff', '/c/d/e.otf', '/a.eot']) expect(page.test(path), path).toBe(false);
    for (const path of ['/ttf', '/coach/woff2', '/x.ttf/y', '/parent/child']) expect(page.test(path), path).toBe(true);
  });
});
