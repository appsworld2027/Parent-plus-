// S-13 (CP-G1, R-G3, R-G1): the invite text holds coach name, class name and a link only; never a child name, progress, or a wa.me link carrying child content.
// Prototype v4 `invite` view message: "Hi! <coach> invites you to join <class> on Parent Plus. Open this link to connect: <link>".
// The builder is inviteMessage in src/roster/families.ts (v4 wording when the Parent workspace link is known; the single-use code stays, decision P43).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROOT } from '../../helpers';
import { firstWhatsappPhone, whatsappLink } from '../../../../src/outbound/familyWhatsapp';
import { inviteMessage } from '../../../../src/roster/families';

// The wording is in the library since 23 Dec 2026 (QA-DEF-13359): the builder's message is read, and the lines it fills.
const LINES = Object.entries(JSON.parse(readFileSync(join(ROOT, 'src/library/data/copy/lanes/more-a.en.json'), 'utf8')) as Record<string, string>).filter(([, v]) => v.includes('invites you to join')).map(([, v]) => v);

describe('S-13 invite text carries no child content', () => {
  it('S-13 T12 an invite message builder exists with the v4 wording "invites you to join" and "Open this link to connect"', () => {
    const text = inviteMessage('Meera', 'The Creative Room', 'c'.repeat(64), 'https://coach.example.test/parent');
    expect(text).toContain('Hi! Meera invites you to join The Creative Room on Parent Plus. Open this link to connect: https://');
  });
  it('S-13 T13 the invite message names no child, no progress and no feedback text for any child name in the fixture', () => {
    expect(LINES.length, 'no invite line in the library').toBeGreaterThan(0);
    for (const line of LINES) {
      for (const [, value] of line.matchAll(/\{(\w+)\}/g)) expect(['coach', 'academy', 'link', 'code'], line).toContain(value);
      for (const bad of ['Ria', 'Kabir', 'feedback', 'progress', 'attendance', 'photo']) expect(line.toLowerCase().includes(bad.toLowerCase()), `invite line says ${bad}`).toBe(false);
    }
  });
  it('S-13 T14 a WhatsApp hand-off needs a real international number: bad numbers and empty messages produce no link, and the first usable number is chosen', () => {
    const msg = 'Hi! Meera invites you to join The Creative Room on Parent Plus. Open this link to connect: https://parentplus.example/join/the-creative-room';
    expect(whatsappLink('+919876500001', msg)).toBe(`https://wa.me/919876500001?text=${encodeURIComponent(msg)}`);
    expect(whatsappLink('9876500001', msg)).toBeNull(); expect(whatsappLink('+919876500001', '   ')).toBeNull();
    expect(firstWhatsappPhone([null, '12345', '+919876500002'])).toBe('+919876500002');
  });
});
