// QA M2 (P137 on #462): the share guard is the shared public-text validator (src/coachpage/validate.ts, W3.0 #450), so the
// lookalike, accented, other-script and spelled-out bypasses are caught here exactly as on the page. Fictional names only.
import { describe, expect, it } from 'vitest';
import { shareGuard, shareText } from '../../src/sharing';

const url = 'https://coachplus.in/c/tok123';
const learners = ['Riya', 'रिया'];
const snap = { published: true, url, coachName: 'Fictional Ananya', subject: 'Drawing' };

describe('9.12 share guard uses the shared validator', () => {
  it.each([
    ['Cyrillic і lookalike', 'Drawing with Rіya'],
    ['accented', 'Drawing with Ríya'],
    ['Devanagari name', 'Drawing with रिया'],
  ])('9.12 learner name, %s, is blocked', (_k, text) => {
    expect(shareGuard(`${text} ${url}`, url, learners, 'Fictional Ananya')).toBe('Remove learner names from your page before sharing.');
  });
  it.each([
    ['Devanagari digits', 'Call ९८७६५४३२१०'],
    ['full-width digits', 'Call ９８７６５４３２１０'],
    ['spelled-out email', 'mail a at b dot com'],
    ['bare domain', 'see evil.example.com'],
    ['street address', 'Classes at 12 Park Road'],
  ])('9.12 contact or address, %s, is blocked', (_k, text) => {
    expect(shareGuard(`Drawing ${text} ${url}`, url, [], 'Fictional Ananya')).not.toBeNull();
  });
  it('9.12 every generated message (7 formats × 2 languages) passes the shared validator for a clean page', () => {
    for (const f of ['page', 'card', 'dp', 'group', 'brochure', 'qr', 'status'] as const) for (const l of ['en', 'hi'] as const)
      expect(shareText(snap, f, l, learners).ok, `${f}/${l}`).toBe(true);
  });
});
