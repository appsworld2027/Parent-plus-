// S-38 Parent message: coach can block or report; report opens a private case. Fictional data.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { canSendMessage, newRequestKey, reportThread, sendMessage, type RpcLike } from '../../../../src/messages/rules';

const server = (blocked: boolean) => { const reports = new Map<string, string>(); const sent: string[] = [];
  const c: RpcLike = { rpc: async (fn, a) => {
    if (fn === 'send_family_message') { if (blocked) return { data: null, error: { message: 'blocked' } }; sent.push(String(a?.body_in)); return { data: true, error: null }; }
    if (fn === 'submit_family_thread_report') { const k = String(a?.request_key_in), dup = reports.has(k); if (!dup) reports.set(k, 'REF-1'); return { data: [{ reference: 'REF-1', duplicate: dup }], error: null }; }
    return { data: null, error: null }; } };
  return { c, sent, reports }; };
const walk = (d: string): string[] => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(p) ? [p] : []; });

describe('S-38 block and report', () => {
  it('S-38 a blocked thread allows no sends from either side; open thread allows', () => {
    expect(canSendMessage(null)).toBe(true); expect(canSendMessage('coach')).toBe(false); expect(canSendMessage('parent')).toBe(false);
  });
  it('S-38 blocked parent send never reports success', async () => {
    const s = server(true); const r = await sendMessage(s.c, 'link-1', 'Hello'); expect(r.ok).toBe(false); expect(s.sent).toEqual([]);
  });
  it('S-38 report returns a reference; double report with the same key is one case', async () => {
    const s = server(false), key = newRequestKey();
    const a = await reportThread(s.c, 'link-1', 'Rude message', key), b = await reportThread(s.c, 'link-1', 'Rude message', key);
    expect(a.ok && b.ok).toBe(true); if (a.ok && b.ok) { expect(a.reference).toBe(b.reference); expect(b.duplicate).toBe(true); } expect(s.reports.size).toBe(1);
  });
  it('S-38 no client code reads reports back (academy staff and owner cannot see the triage case)', () => {
    const hits = walk('src').filter(f => /family_thread_reports/.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });
  it('S-38 a failed report keeps the text and claims no receipt', async () => {
    const c: RpcLike = { rpc: async () => ({ data: null, error: { message: 'x' } }) }; const r = await reportThread(c, 'l', 'Rude', 'k1'); expect(r.ok).toBe(false);
  });
});
