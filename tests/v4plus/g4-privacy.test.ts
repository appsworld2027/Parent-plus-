// G+4 evidence (lane P195): privacy audit of every outbound V4+ string, and analytics carrying no child or page text.
//  A. child content stays in the app: no WhatsApp/mail/SMS link builder anywhere in the V4+ source areas; the only OS share
//     calls are the two public page-link buttons; policy functions say no; sharing text is guarded in English and Hindi.
//  B. push text carries no child content: the last-line-of-defence builder turns anything that is not one of three fixed
//     sentence shapes into a generic line.
//  C. analytics: the payload and the database row hold exactly four fields, and hostile input never reaches the sink.
// Static scans read source files; runtime checks call the real functions. Fictional data only. No hosted calls.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { childContentOutsideAppAllowed } from '../../src/privacy/childContentChannels';
import { SHARE_FORMATS, shareAllowed, shareText } from '../../src/sharing';
import { createInsertSink, createTracker, PRODUCT_EVENTS, toPayload } from '../../src/analytics';
import { dueReminders, type CoachReminders } from '../../src/classes/coachReminders';
import { pushBody, serverDueReminders } from '../../supabase/functions/coach-reminders/rule';

const V4PLUS_AREAS = ['curriculum', 'persona', 'insights', 'teaching', 'teachingpath', 'possibilities', 'experience', 'identity', 'space', 'sharing', 'learning', 'faq', 'creative', 'coachpage', 'analytics', 'observations'];
const walk = (d: string): string[] => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : []; });
const files = V4PLUS_AREAS.flatMap(a => walk(join('src', a)));
const withText = files.map(f => ({ f, t: readFileSync(f, 'utf8') }));

describe('G+4 privacy A: child content stays in the app', () => {
  it('scans a real set of V4+ source files', () => { expect(files.length).toBeGreaterThan(150); });
  it('no V4+ source builds a WhatsApp, mail, SMS or tel link (those live only in src/outbound, behind the V4 allow-list)', () => {
    const hits = withText.filter(x => /wa\.me|api\.whatsapp\.com|whatsapp:\/\/|mailto:|sms:|tel:/i.test(x.t)).map(x => x.f);
    expect(hits).toEqual([]);
  });
  it('the only OS share-sheet calls in V4+ areas are the two page-link buttons (public marketing link, no child data)', () => {
    const hits = withText.filter(x => /Share\.share\(|navigator\.share\(/.test(x.t)).map(x => x.f).sort();
    expect(hits).toEqual(['src/coachpage/CoachPageCard.tsx', 'src/coachpage/PageEditorHost.tsx']);
  });
  it('policy: child content outside the app is never allowed, and only public text may be shared', () => {
    expect(childContentOutsideAppAllowed()).toBe(false);
    expect(shareAllowed('public')).toBe(true);
    expect(shareAllowed('child-report')).toBe(false);
  });
  it('every share message (7 formats × English and Hindi) is clean, link-only, and blocks a learner name', () => {
    const snap = { published: true, url: 'https://example.test/c/ananya-art', coachName: 'Ananya Rao', subject: 'Drawing' };
    for (const f of SHARE_FORMATS) for (const lang of ['en', 'hi'] as const) {
      const r = shareText(snap, f, lang, ['Riya Shah', 'Kabir Mehta']);
      expect(r.ok, `${f}/${lang}`).toBe(true);
      if (r.ok) { expect(r.text.replace(snap.url, '')).not.toMatch(/https?:|@|\+?\d{6,}|Riya|Kabir/); }
    }
    // A learner name typed into the subject is either blocked or never reaches the text (some messages do not use the subject).
    for (const f of SHARE_FORMATS) for (const lang of ['en', 'hi'] as const) { const r = shareText({ ...snap, subject: 'Riya Shah art' }, f, lang, ['Riya Shah']); expect(r.ok ? r.text : '', `${f}/${lang}`).not.toMatch(/Riya/); }
    expect(shareText({ ...snap, subject: 'Riya Shah art' }, 'page', 'en', ['Riya Shah']).ok).toBe(false);
    expect(shareText({ ...snap, published: false }, 'page', 'en', []).ok).toBe(false);
  });
});

describe('G+4 privacy B: push text carries no child content', () => {
  const ALL: CoachReminders = { beforeClass: true, endOfDay: true, holiday: true };
  it('free text, a child name, a number-bearing sentence or an unknown batch name all become the generic line', () => {
    const GENERIC = 'You have a reminder in Parent Plus.';
    const bad = [
      { kind: 'beforeClass' as const, key: 'k1', text: 'Riya Shah missed class and owes ₹1,500.' },
      { kind: 'endOfDay' as const, key: 'k2', text: 'Kabir Mehta needs a feedback draft.' },
      { kind: 'holiday' as const, key: 'k3', text: 'Call Riya on 9876543210 today.' },
      { kind: 'beforeClass' as const, key: 'k4', text: 'Riya Shah starts at 16:00.' },
    ];
    for (const b of bad) expect(pushBody(b, { allowedBatchNames: ['Little Strokes'] }).body, b.text).toBe(GENERIC);
    for (const b of bad) expect(pushBody(b, { allowedBatchNames: ['Little Strokes'] }).title).toBe('Parent Plus');
  });
  it('real reminders pass through as one of three fixed shapes and equal what the app shows', () => {
    const cls = (id: string, at: string) => ({ id, batch_id: 'b1', starts_at: at, ends_at: at, room: '', status: 'scheduled' as const, attendance_revision: 0 });
    const input = { sessions: [cls('s1', '2026-12-14T11:00:00Z')], now: new Date('2026-12-14T10:30:00Z'), timezone: 'Asia/Kolkata', holidayDates: [] as string[], batchNames: { b1: 'Little Strokes' }, drafts: 0 };
    const due = serverDueReminders(ALL, input);
    expect(due).toEqual(dueReminders(ALL, input));
    expect(due.length).toBeGreaterThan(0);
    for (const d of due) { const p = pushBody(d, { allowedBatchNames: ['Little Strokes'] }); expect(p.body).toBe(d.text); expect(p.url).toBe('/coach'); expect(Object.keys(p).sort()).toEqual(['body', 'tag', 'title', 'url']); }
  });
  it('the push function source holds no table read of child, attendance, feedback or observation data', () => {
    const src = ['handler.ts', 'index.ts', 'rule.ts'].map(f => readFileSync(join('supabase/functions/coach-reminders', f), 'utf8')).join('\n');
    expect(src).not.toMatch(/from\(['"`](students?|children|attendance|observations?|feedback\w*|enrolments|parent_\w+)['"`]\)/);
  });
});

describe('G+4 analytics: no child or page text', () => {
  const uid = '00000000-0000-4000-8000-000000000001';
  it('every closed event yields exactly the allowed keys, even when hostile extras are passed', () => {
    for (const event of PRODUCT_EVENTS) {
      const p = toPayload({ event, coachId: uid, childName: 'Riya Shah', pageText: 'Weekend classes at my home', learners: 14, phone: '9876543210' } as never)!;
      expect(p, event).not.toBeNull();
      expect(Object.keys(p).every(k => ['event', 'coachId', 'pack', 'card'].includes(k)), event).toBe(true);
      expect(JSON.stringify(p)).not.toMatch(/Riya|Weekend|9876543210|14\b/);
    }
  });
  it('the database row is exactly user_id, event, pack, card; a free-text card or pack never gets that far', async () => {
    const inserted: Record<string, unknown>[][] = [];
    const sink = createInsertSink({ from: () => ({ insert: async rows => { inserted.push(rows as Record<string, unknown>[]); return { error: null }; } }) });
    const t = createTracker({ send: sink, batchSize: 1 });
    t.track({ event: 'card_opened', coachId: uid, card: 'Riya Shah' as never, pack: 'my own text' as never });
    t.track({ event: 'card_opened', coachId: uid, card: 'tryThis', pack: 'drawing' });
    await new Promise(r => setTimeout(r, 0));
    expect(inserted).toHaveLength(1);
    expect(inserted[0]).toEqual([{ user_id: uid, event: 'card_opened', pack: 'drawing', card: 'tryThis' }]);
    expect(Object.keys(inserted[0][0]).sort()).toEqual(['card', 'event', 'pack', 'user_id']);
  });
  it('the table candidate has only those columns plus id and timestamp (no text column that could hold child or page text)', () => {
    const sql = readFileSync('supabase/candidates/202612151960_product_events.sql', 'utf8');
    const create = /create table[^(]*\(([\s\S]*?)\);\s*\n/i.exec(sql)?.[1] ?? '';
    const cols = create.split('\n').map(l => l.trim().split(/\s+/)[0]).filter(c => /^[a-z_]+$/.test(c) && !['constraint', 'primary', 'check', 'foreign', 'unique'].includes(c));
    expect(cols.length).toBeGreaterThan(2);
    expect(sql).toMatch(/pack ~ '\^\[a-z_\]\{2,30\}\$'/); // short code shape only: a sentence cannot be stored
    expect(sql).toMatch(/card ~ '\^\[A-Za-z\]\{2,30\}\$'/);
    expect(cols.filter(c => !['id', 'user_id', 'event', 'pack', 'card', 'created_at', 'occurred_at', 'at'].includes(c))).toEqual([]);
  });
});
