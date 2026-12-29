// 8.14 handler (api/coach-head.ts) with a fake fetch. Fictional data only.
import { describe, expect, it, vi } from 'vitest';
import { handleCoachHead } from '../../api/coach-head';
import { defaultHead } from '../../src/coachpage/serverHead';

const HTML = '<!doctype html><html><head><title>Parent Plus</title></head><body></body></html>';
// V6.5 section 5.2: when there is no page to tell of, the default page carries the present picture and nothing else.
const PLAIN = HTML.replace('</head>', `${defaultHead('https://pp.example.app')}</head>`);
const SNAP = { coach_name: 'Fictional Ananya', activity: 'Clay modelling', age_group: '4 to 7', area: 'Fictional Nagar', slug: 'fictional-clay', published: true };
const cfg = { supabaseUrl: 'https://fake.supabase.test', key: 'sb_publishable_fake', trusted: ['https://pp.example.app'] };
const req = (path: string) => new Request(`https://pp.example.app${path}`, { headers: { host: 'pp.example.app' } });
const mk = (rpc: () => Promise<Response>, index: () => Promise<Response> = async () => new Response(HTML, { status: 200 })) =>
  vi.fn(async (url: string | URL | Request, _init?: RequestInit) => String(url).includes('/rest/v1/rpc/') ? rpc() : index());

describe('coach-head handler', () => {
  it('injects the head for a published slug and calls the RPC with the ref only', async () => {
    const f = mk(async () => Response.json(SNAP));
    const r = await handleCoachHead(req('/c/fictional-clay'), { fetch: f as never, ...cfg });
    const body = await r.text();
    expect(r.status).toBe(200); expect(body).toContain('og:title'); expect(body).toContain('Fictional Ananya · Clay modelling'); expect(r.headers.get('content-type')).toMatch(/text\/html/);
    const call = f.mock.calls.find(c => String(c[0]).includes('/rpc/public_coach_page_v2'))!;
    expect(JSON.parse((call[1] as RequestInit).body as string)).toEqual({ p_ref: 'fictional-clay' });
  });
  it('serves the plain index for a null (unpublished) result', async () => {
    const r = await handleCoachHead(req('/c/fictional-clay'), { fetch: mk(async () => Response.json(null)) as never, ...cfg });
    expect(await r.text()).toBe(PLAIN);
  });
  it('fails closed to the default page on RPC error, network throw, bad ref and missing config', async () => {
    for (const [path, rpc, c] of [
      ['/c/fictional-clay', async () => new Response('boom', { status: 500 }), cfg], ['/c/fictional-clay', async () => { throw new Error('net'); }, cfg],
      ['/c/Bad_Ref!', async () => Response.json(SNAP), cfg], ['/c/fictional-clay', async () => Response.json(SNAP), { ...cfg, supabaseUrl: '', key: '' }],
    ] as const) { const r = await handleCoachHead(req(path), { fetch: mk(rpc) as never, ...c }); expect(r.status).toBe(200); expect(await r.text()).toBe(PLAIN); }
  });
  it('returns 502 when even the default page cannot be read', async () => {
    const r = await handleCoachHead(req('/c/fictional-clay'), { fetch: mk(async () => Response.json(SNAP), async () => new Response('x', { status: 500 })) as never, ...cfg });
    expect(r.status).toBe(502);
  });
});

describe('origin pinning (QA-13)', () => {
  const spoof = (host: string, hdr = 'x-forwarded-host') => new Request('https://pp.example.app/c/fictional-clay', { headers: { host: 'pp.example.app', [hdr]: host } });
  it('a spoofed x-forwarded-host is never fetched; the default page comes from the trusted origin and no head or RPC call happens', async () => {
    for (const h of ['attacker.example', 'pp.example.app.attacker.example', 'pp.example.app@attacker.example', 'http://pp.example.app']) {
      const f = mk(async () => Response.json(SNAP)); const r = await handleCoachHead(spoof(h), { fetch: f as never, ...cfg });
      expect(await r.text(), h).toBe(HTML);
      expect(f.mock.calls.every(c => String(c[0]).startsWith('https://pp.example.app/index.html')), h).toBe(true);
      expect(f.mock.calls.some(c => String(c[0]).includes('/rpc/')), h).toBe(false);
    }
  });
  it('with no trusted origin configured it fails closed with 502 and fetches nothing', async () => {
    const f = mk(async () => Response.json(SNAP)); const r = await handleCoachHead(req('/c/fictional-clay'), { fetch: f as never, ...cfg, trusted: [] });
    expect(r.status).toBe(502); expect(f).not.toHaveBeenCalled();
  });
  it('a second trusted host (custom domain) gets its own head and image origin', async () => {
    const r = await handleCoachHead(spoof('www.example.org'), { fetch: mk(async () => Response.json(SNAP)) as never, ...cfg, trusted: ['https://pp.example.app', 'https://www.example.org'] });
    expect(await r.text()).toContain('https://www.example.org/og-coach-page.png');
  });
});

describe('vercel.json', () => {
  it('routes /c/:ref to the function first and keeps the SPA catch-all after it', async () => {
    const { readFileSync } = await import('node:fs');
    const cfg = JSON.parse(readFileSync('vercel.json', 'utf8')) as { rewrites: { source: string; destination: string }[] };
    expect(cfg.rewrites[0]).toEqual({ source: '/c/:ref([A-Za-z0-9-]+)', destination: '/api/coach-head?ref=:ref' });
    expect(cfg.rewrites[cfg.rewrites.length - 1]).toMatchObject({ source: expect.stringMatching(/^\/\(\(\?!_expo\/\|assets\/\|/), destination: '/index.html' });
  });
});
