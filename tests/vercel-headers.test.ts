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
  it('keeps the single-page rewrite', () => { expect(config.rewrites).toEqual([{ source: '/c/:ref([A-Za-z0-9-]+)', destination: '/api/coach-head?ref=:ref' }, { source: '/open', destination: '/open.html' }, { source: '/(.*)', destination: '/index.html' }]); }); // 8.14: the coach-page head function comes first; FB16 S5 A2: /open serves the store-redirect page before the catch-all; the single-page catch-all stays last
});
