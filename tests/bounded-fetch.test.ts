// QA-DEF-4101: the shared request budget must cover the whole response, not only the headers. Before this, the
// timer was cleared as soon as headers arrived, so a body that stalled left the Students screen loading forever.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { boundedFetch } from '../src/auth/requestBudget';

const stalledBody = (signal?: AbortSignal | null) => new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('[')); signal?.addEventListener('abort', () => c.error(new DOMException('aborted', 'AbortError'))); } }), { status: 200 });
afterEach(() => { vi.useRealTimers(); });

describe('boundedFetch (QA-DEF-4101)', () => {
  it('a response whose body never finishes is aborted within the budget', async () => {
    vi.useFakeTimers();
    const f = boundedFetch(async (_i, init) => stalledBody(init?.signal), () => 15_000);
    const read = f('https://x.supabase.co/rest/v1/students').then(r => r.text());
    const outcome = read.then(() => 'read', e => (e as Error).name);
    await vi.advanceTimersByTimeAsync(15_001);
    expect(await outcome).toBe('AbortError');
  });
  it('a normal response keeps status, headers and body', async () => {
    const f = boundedFetch(async () => new Response('[{"id":1}]', { status: 206, headers: { 'content-range': '0-0/1' } }), () => 15_000);
    const r = await f('https://x.supabase.co/rest/v1/students');
    expect(r.status).toBe(206); expect(r.headers.get('content-range')).toBe('0-0/1'); expect(await r.json()).toEqual([{ id: 1 }]);
  });
  it('a 204 reply (no body) is returned without error', async () => {
    const f = boundedFetch(async () => new Response(null, { status: 204 }), () => 15_000);
    expect((await f('https://x.supabase.co/rest/v1/rpc/x')).status).toBe(204);
  });
  it('a caller abort still aborts the request', async () => {
    const caller = new AbortController();
    const f = boundedFetch((_i, init) => new Promise((_, reject) => init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))), () => 15_000);
    const p = f('https://x.supabase.co/rest/v1/students', { signal: caller.signal });
    caller.abort();
    await expect(p).rejects.toThrow('aborted');
  });
  it('hands each answer to the observer (session-ended signal) with its URL and status', async () => {
    const seen: Array<[string, number]> = [];
    const f = boundedFetch(async () => new Response('{}', { status: 401 }), () => 15_000, (url, status) => seen.push([url, status]));
    await f('https://x.supabase.co/rest/v1/students');
    expect(seen).toEqual([['https://x.supabase.co/rest/v1/students', 401]]);
  });
});
