import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { reminder } from '../../../../src/fees/reminder';
import { proposeText, replyText, seatOfferText, welcomeText } from '../../../../src/trials/rules';
import { shareLink, templateUpdate, validateUpdate } from '../../../../src/classshare/plan';

// R-G1 / R-G2: child content never leaves the app. Only these files may build an outside-app (WhatsApp) link, and only for the
// non-child-content uses named in R-G2 (fee reminder/receipt to one family, trial replies, visitor reply, class-page style group text).
const ROOT = join(__dirname, '../../../..');
export const ALLOWED: Record<string, string> = {
  'src/observations/whatsapp.ts': 'link builder definition (no caller may pass child content; guarded below)',
  'src/classshare/plan.ts': 'group share link definition; text must never name a child',
  'src/fees/FeesScreen.tsx': 'fee reminder / receipt to one family',
  'src/trials/TrialRequestsCard.tsx': 'trial reply to one family',
  'src/visitors/VisitorRequestsCard.tsx': 'visitor trial reply',
  // Legacy component: nothing renders it any more (tests/child-content-channels.test.ts). It builds feedback links, so it is listed
  // here only so the gap is visible; V1-PRIV-06 fails if any screen imports it.
  'src/observations/WhatsAppReview.tsx': 'LEGACY dead component carrying feedback; must stay unused',
};
const PATTERN = /wa\.me|whatsappLink|shareLink/;
export function walk(dir: string): string[] {
  return readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(n) ? [p] : []; });
}
export function offenders(files: Record<string, string>, allowed = ALLOWED): string[] {
  return Object.entries(files).filter(([f, text]) => PATTERN.test(text) && !(f in allowed)).map(([f]) => f);
}
const src = Object.fromEntries(walk(join(ROOT, 'src')).map(p => [relative(ROOT, p), readFileSync(p, 'utf8')]));
const CHILD_WORDS = /progress|feedback|photo|picture|safety|report card|observation|behaviou?r|attendance|absent/i;
const inv: any = { student_name: 'Asha', billing_month: '2026-11-01', balance_paise: 50000, due_on: '2026-11-01', voided_at: null };

describe('V1-PRIV child content stays in the app (R-G1, R-G2)', () => {
  it('V1-PRIV-01 only allow-listed files use wa.me / whatsappLink / shareLink anywhere in src', () => {
    expect(offenders(src)).toEqual([]);
  });
  it('V1-PRIV-02 detector catches a deliberate bad link (scratch copy, nothing committed)', () => {
    const scratch = { ...src, 'src/observations/ObservationsScreen.tsx': "const l = `https://wa.me/9199?text=${progress}`;" };
    expect(offenders(scratch)).toEqual(['src/observations/ObservationsScreen.tsx']);
    expect(offenders({ 'src/messages/x.ts': 'whatsappLink(p, m)' })).toEqual(['src/messages/x.ts']);
  });
  it('V1-PRIV-03 every allow-listed file still exists (stale entries are removed, not left as loopholes)', () => {
    for (const f of Object.keys(ALLOWED)) expect(src[f], f).toBeDefined();
  });
  it('V1-PRIV-04 allowed WhatsApp texts (fees, trials, visitors) carry no progress, feedback, photo or safety words', () => {
    const texts = [
      ...[invWith(3), invWith(15), invWith(40)].map(i => reminder('Clay Club', i, '2026-12-04')!.text),
      replyText({ academy: 'Clay Club', batch: 'Sat', child: 'Asha', decision: 'accepted', note: '', position: null }),
      replyText({ academy: 'Clay Club', batch: 'Sat', child: 'Asha', decision: 'waitlisted', note: '', position: 2 }),
      proposeText({ academy: 'Clay Club', batch: 'Sat', child: 'Asha', time: 'Sat 10am' }),
      seatOfferText({ academy: 'Clay Club', batch: 'Sat', child: 'Asha' }),
      welcomeText({ academy: 'Clay Club', batch: 'Sat', child: 'Asha' }),
    ];
    for (const t of texts) expect(t, t).not.toMatch(CHILD_WORDS);
  });
  it('V1-PRIV-05 visitor reply text built in VisitorRequestsCard has no child-content words', () => {
    const line = /`(Hello, thank you for asking[^`]*)`/.exec(src['src/visitors/VisitorRequestsCard.tsx'])![1];
    expect(line).not.toMatch(CHILD_WORDS);
  });
  it('V1-PRIV-06 the legacy feedback WhatsApp component is imported by no screen under src', () => {
    const users = Object.entries(src).filter(([f, t]) => f !== 'src/observations/WhatsAppReview.tsx' && /WhatsAppReview/.test(t)).map(([f]) => f);
    expect(users).toEqual([]);
  });
  it('V1-PRIV-07 group/class share text never names a child; text that does is refused', () => {
    const names = ['Asha Rao', 'Dev'];
    const t = templateUpdate({ academy: 'Clay Club', className: 'Sat Clay', date: '5 Dec', presentCount: 7, topic: 'we made bowls' });
    expect(validateUpdate(t, names, ['Clay Club', 'Sat Clay'])).toBeNull();
    expect(shareLink(t)).toMatch(/^https:\/\/wa\.me\/\?text=/);
    expect(validateUpdate('Asha did really well today', names)).not.toBeNull();
    expect(validateUpdate('Great work, Dev!', names)).not.toBeNull();
    expect(validateUpdate('Great work, ASHA', names)).not.toBeNull();
  });
  it('V1-PRIV-08 check-ins and messages screens render no WhatsApp action and state in-app delivery', () => {
    for (const f of Object.keys(src).filter(f => /^src\/(checkins|messages|quickstart)\//.test(f))) expect(src[f], f).not.toMatch(PATTERN);
    expect(src['src/messages/MessageThread.tsx']).toMatch(/Nothing is sent by WhatsApp or SMS/);
  });
});
function invWith(daysOverdue: number) {
  const d = new Date(Date.parse('2026-12-04T00:00:00Z') - daysOverdue * 86_400_000).toISOString().slice(0, 10);
  return { ...inv, due_on: d };
}
