// V4+ 15.07 scheduled push for opted-in coaches (D-V4P-L7-02). Pure orchestration with injected dependencies so it is testable without Deno or the network.
// Fail closed: unreadable targets -> 500 and nothing sent; no opt-in -> nothing sent; claim (rate limit + once per key) before each send; claim released if every send fails.
import { pushBody, serverDueReminders, type Prefs, type RuleInput } from './rule.ts';

export type Sub = { endpoint: string; p256dh: string; auth: string };
export type ReminderTarget = { userId: string; academyId: string; timezone: string; prefs: Prefs; subs: Sub[]; input: Omit<RuleInput, 'now' | 'timezone'> };
export type ReminderDeps = {
  authorised: (req: Request) => boolean;
  now: () => Date;
  loadTargets: () => Promise<ReminderTarget[]>;
  claim: (userId: string, key: string) => Promise<'ok' | 'dup' | 'limited'>;
  release: (userId: string, key: string) => Promise<void>;
  send: (sub: Sub, payload: string) => Promise<'sent' | 'gone' | 'failed'>;
  forget: (endpoint: string) => Promise<void>;
};
// Same guard as notify-batch: only real browser push services, https, default port.
const PUSH_HOST = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/i;
export const safeEndpoint = (e: string) => { try { const u = new URL(e); return u.protocol === 'https:' && (u.port === '' || u.port === '443') && PUSH_HOST.test(u.hostname); } catch { return false; } };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } });

export function createReminderHandler(d: ReminderDeps) {
  return async (req: Request): Promise<Response> => {
    if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
    if (!d.authorised(req)) return json({ error: 'Not allowed' }, 401);
    let targets: ReminderTarget[];
    try { targets = await d.loadTargets(); } catch { return json({ error: 'Could not send' }, 500); }
    let sent = 0, failed = 0, skipped = 0;
    for (const t of targets) {
      try {
        if (!t.prefs.beforeClass && !t.prefs.endOfDay && !t.prefs.holiday) { skipped++; continue; } // opt-in only
        const subs = t.subs.filter(s => safeEndpoint(s.endpoint)).slice(0, 10);
        if (!subs.length) { skipped++; continue; }
        const due = serverDueReminders(t.prefs, { ...t.input, now: d.now(), timezone: t.timezone });
        for (const r of due) {
          if ((await d.claim(t.userId, r.key)) !== 'ok') { skipped++; continue; }
          const payload = JSON.stringify(pushBody(r, { allowedBatchNames: Object.values(t.input.batchNames) }));
          let delivered = 0;
          for (const s of subs) {
            const res = await d.send(s, payload).catch(() => 'failed' as const);
            if (res === 'sent') delivered++; else if (res === 'gone') await d.forget(s.endpoint);
          }
          if (delivered) sent++; else { failed++; await d.release(t.userId, r.key); } // retry on the next tick
        }
      } catch { failed++; }
    }
    return json({ sent, failed, skipped });
  };
}
