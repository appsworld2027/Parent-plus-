// Lane L10 (W3.7), module 23 Sharing Engine: share messages per format (9.12) and the channel rule (A8). Fictional data only.
import { describe, expect, it } from 'vitest';
import { SHARE_FORMATS, shareAllowed, shareText, shareGuard, type ShareSnapshot } from '../../src/sharing';

const snap: ShareSnapshot = { published: true, url: 'https://coachplus.in/c/tok123', coachName: 'Fictional Ananya', subject: 'Drawing', version: 3 };
const learners = ['Aarav Mehta', 'Riya']; // shared validator blocks every name part, so learner names share no word with the coach

describe('9.12 share message generator', () => {
  it('9.12 every format has an English and a Hindi message that carries the published link', () => {
    for (const f of SHARE_FORMATS) for (const lang of ['en', 'hi'] as const) {
      const r = shareText(snap, f, lang, learners);
      expect(r.ok, `${f}/${lang}`).toBe(true);
      if (r.ok && f !== 'group') expect(r.text).toContain(snap.url);
    }
  });
  it('9.12 English page message names the coach and subject; Hindi differs from English', () => {
    const en = shareText(snap, 'page', 'en', []), hi = shareText(snap, 'page', 'hi', []);
    expect(en).toEqual({ ok: true, text: 'Drawing classes with Fictional Ananya: details for parents are here: https://coachplus.in/c/tok123' });
    expect(hi.ok && en.ok && hi.text !== en.text).toBe(true);
  });
  it('9.12 the group welcome says child updates arrive privately in Parent Plus (never in the group)', () => {
    const r = shareText(snap, 'group', 'en', []); expect(r.ok && r.text).toContain('privately in Parent Plus');
  });
  it('9.12 an unpublished page has no message (nothing to link to)', () => {
    expect(shareText({ ...snap, published: false, url: null }, 'page', 'en', [])).toEqual({ ok: false, reason: 'Publish your page to get a link to share.' });
  });
  it('9.12 QA L1: published false blocks the message even when a URL is set (never share a stale or draft link)', () => {
    expect(shareText({ ...snap, published: false }, 'page', 'en', [])).toEqual({ ok: false, reason: 'Publish your page to get a link to share.' });
    expect(shareText({ ...snap, url: '' }, 'qr', 'hi', [])).toEqual({ ok: false, reason: 'Publish your page to get a link to share.' });
  });
  it('9.12 guard: a learner name in the public text blocks the message (A8)', () => {
    const r = shareText({ ...snap, subject: 'Drawing with Riya' }, 'page', 'en', learners);
    expect(r).toEqual({ ok: false, reason: 'Remove learner names from your page before sharing.' });
    expect(shareGuard('Drawing with aarav mehta', snap.url!, learners)).not.toBeNull();
    expect(shareGuard('Drawing with Ariyan', snap.url!, learners)).toBeNull(); // whole words only
  });
  it('9.12 guard: no contact other than the link (phone, email, another link)', () => {
    for (const bad of ['Call 98765 43210', 'mail me a@b.co', 'see www.example.com', 'see https://evil.example']) expect(shareGuard(`Drawing ${bad} ${snap.url}`, snap.url!, []), bad).not.toBeNull();
    expect(shareText({ ...snap, coachName: 'Ananya 9876543210' }, 'page', 'en', []).ok).toBe(false);
  });
  it('9.12 an unknown format falls back to the page message', () => {
    const r = shareText(snap, 'nope' as never, 'en', []); expect(r.ok && r.text).toContain('details for parents');
  });
});

describe('A8 only public marketing text leaves the app', () => {
  it('9.12 public text may go to the share sheet (WhatsApp included); child reports never', () => {
    expect(shareAllowed('public')).toBe(true);
    expect(shareAllowed('child-report')).toBe(false);
    expect(shareAllowed('anything' as never)).toBe(false);
  });
});
