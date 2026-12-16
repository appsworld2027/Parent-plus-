// Gate G1 executable checks (P30). Run by the gate reviewer with: V4_STRICT=1 npx vitest run testing/v4/unit/g1-privacy.test.ts
// R-G1: child content only in app; push body exactly "New update from your coach"; no wa.me link carrying child content.
import { describe, expect, it } from 'vitest';
import { readdirSync, statSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pushPayload } from '../../../supabase/functions/notify-batch/payload';
import { ROOT, readText } from '../helpers';

const EXACT = 'New update from your coach';

describe('G1 push body is content-free', () => {
  it('G1 S-46 pushPayload is exactly {Parent Plus, "New update from your coach", /parent}', () => {
    expect(pushPayload()).toEqual({ title: 'Parent Plus', body: EXACT, url: '/parent' });
    expect(pushPayload().body).toBe(EXACT);
  });
  it('G1 pushPayload ignores any argument (batch name, child name, coach text)', () => {
    const p = (pushPayload as (...a: unknown[]) => { body: string })('Maths Batch A', 'Aarav has a fever', { child: 'Ria' });
    expect(JSON.stringify(p)).not.toMatch(/Aarav|Ria|Maths|fever/);
    expect(p.body).toBe(EXACT);
  });
  it('G1 the push sender sends only pushPayload() and builds no other notification body', () => {
    const src = readText('supabase/functions/notify-batch/index.ts');
    expect(src).toMatch(/JSON\.stringify\(pushPayload\(\)\)/);
    const sends = [...src.matchAll(/sendNotification\([^)]*\)/g)].map(m => m[0]);
    expect(sends.length).toBeGreaterThan(0);
    for (const s of sends) expect(s).toMatch(/\bpayload\b/);
    expect(src).not.toMatch(/body\s*:\s*[`'"]/); // no literal notification body anywhere else in the sender
  });
  it('G1 no other file under supabase/functions builds a push or notification body from child data', () => {
    const files = walk(join(ROOT, 'supabase/functions')).filter(f => /\.(ts|tsx)$/.test(f) && !/notify-batch|coach-reminders/.test(f));
    const bad = files.filter(f => /sendNotification\(|new Notification\(/.test(readFileSync(f, 'utf8'))).map(f => relative(ROOT, f));
    expect(bad).toEqual([]);
  });
  // 15.07 coach reminders are a second, separate sender (to coaches, not parents): its body must come only from pushBody() (rule.ts), which allows three fixed sentence shapes.
  it('G1 coach-reminders sends only a pushBody() payload and nothing else', () => {
    const handler = readText('supabase/functions/coach-reminders/handler.ts');
    expect(handler).toMatch(/JSON\.stringify\(pushBody\(/);
    const idx = readText('supabase/functions/coach-reminders/index.ts');
    const sends = [...idx.matchAll(/sendNotification\([^)]*\)/g)].map(m => m[0]);
    expect(sends.length).toBe(1);
    expect(sends[0]).toMatch(/\bpayload\b/);
    expect(idx).not.toMatch(/body\s*:\s*[`'"]/);
  });
});

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? (n === 'node_modules' ? [] : walk(p)) : [p]; });
}

/** Any outbound WhatsApp link builder: wa.me, api.whatsapp.com, whatsapp:// deep links. */
export const WA = /wa\.me\/|api\.whatsapp\.com\/|whatsapp:\/\//i;
/** Modules that handle child content (roadmap V1: replace hand-offs here with in-app delivery). R-G2 allows WhatsApp only for Class Page link, info sheet, one-family fee reminder, trial replies, parent invite. */
export const CHILD_CONTENT_DIRS = ['src/observations', 'src/classshare', 'src/messages', 'src/checkins', 'src/quickstart', 'src/today', 'src/voice', 'src/parent', 'src/reports', 'src/learning', 'src/teachingpath', 'src/class-media', 'src/photos', 'src/safety'];

describe('G1 static: no WhatsApp link can carry child content', () => {
  it('G1 the detector recognises the three WhatsApp link shapes (oracle self-test)', () => {
    for (const s of ['https://wa.me/919999999999?text=hi', 'https://wa.me/?text=${t}', 'https://api.whatsapp.com/send?text=x', 'whatsapp://send?text=x']) expect(WA.test(s), s).toBe(true);
    expect(WA.test('https://example.com/awa.mention')).toBe(false);
  });
  it('G1 R-G1 no wa.me / WhatsApp link builder in any module that handles child content (fixed 5 Dec: builder moved to src/outbound)', () => {
    const hits: string[] = [];
    for (const d of CHILD_CONTENT_DIRS) {
      const dir = join(ROOT, d);
      let files: string[] = [];
      try { files = walk(dir); } catch { continue; }
      for (const f of files.filter(f => /\.(ts|tsx)$/.test(f))) readFileSync(f, 'utf8').split('\n').forEach((line, i) => { if (WA.test(line)) hits.push(`${relative(ROOT, f)}:${i + 1}`); });
    }
    expect(hits, `WhatsApp link builders in child-content modules:\n${hits.join('\n')}`).toEqual([]);
  });
  it('G1 R-G1 any remaining WhatsApp link in src is outside child-content modules and is one of the R-G2 allowed items (Class Page, info sheet, one-family fee reminder, trial reply, parent invite)', () => {
    const allowed = /class[- ]?page|info[- ]?sheet|fee|trial|invite/i;
    const hits: string[] = [];
    for (const f of walk(join(ROOT, 'src')).filter(f => /\.(ts|tsx)$/.test(f))) {
      const rel = relative(ROOT, f);
      readFileSync(f, 'utf8').split('\n').forEach((line, i) => { if (WA.test(line) && !allowed.test(rel + line)) hits.push(`${rel}:${i + 1}`); });
    }
    expect(hits, `WhatsApp links not on the R-G2 allow-list:\n${hits.join('\n')}`).toEqual([]);
  });
});
