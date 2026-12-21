// ONB W1 foundations (pure parts): FieldError contrast, support mailto, config constants. Fictional data only.
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../src/ui/contrast';
import { FIELD_ERROR_BG, FIELD_ERROR_TEXT } from '../src/ui/fieldErrorColors';
import { SUPPORT_EMAIL, SUBJECT_LIMIT } from '../src/config';
import { supportMailto } from '../src/support/mailto';

describe('ONB-R03 FieldError colours', () => {
  it('red text on pale yellow is at least 4.5:1 (WCAG AA for small text)', () => {
    expect(contrastRatio(FIELD_ERROR_TEXT, FIELD_ERROR_BG)).toBeGreaterThanOrEqual(4.5);
  });
  it('contrastRatio is correct for known pairs', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeLessThan(4.5);
  });
});

describe('ONB-R19 support mailto (S25)', () => {
  it('uses the configured support address', () => { expect(SUPPORT_EMAIL).toBe('Spngmm@gmail.com'); expect(SUBJECT_LIMIT).toBe(3); });
  it('prefills a subject and a body with version, platform and screen', () => {
    const url = supportMailto({ version: '0.14.0+abc1234', platform: 'web', screen: 'Sign in' });
    expect(url.startsWith('mailto:Spngmm@gmail.com?')).toBe(true);
    const q = new URLSearchParams(url.split('?')[1]);
    expect(q.get('subject')).toMatch(/Coach Plus/);
    const body = q.get('body') ?? '';
    expect(body).toContain('App version: 0.14.0+abc1234'); expect(body).toContain('Platform: web'); expect(body).toContain('Screen: Sign in');
  });
  it('percent-encodes (no raw spaces or newlines) and tells people not to send passwords or child details', () => {
    const url = supportMailto({ version: '1', platform: 'ios', screen: 'Home' });
    expect(url).not.toMatch(/[ \n]/);
    const body = new URLSearchParams(url.split('?')[1]).get('body') ?? '';
    expect(body).toMatch(/do not include passwords|never send passwords/i);
  });
  it('never carries a password, token, email or child data even if a caller passes it in the screen field', () => {
    const url = supportMailto({ version: '1', platform: 'web', screen: 'x@y.com password=hunter2 token=abc' } as never);
    const decoded = decodeURIComponent(url);
    expect(decoded).not.toMatch(/hunter2|token=|x@y\.com/);
  });
  it('limits long values', () => {
    const url = supportMailto({ version: 'v'.repeat(500), platform: 'web', screen: 'Home' });
    expect(url.length).toBeLessThan(1200);
  });
});
