// S-13 (CP-G1, R-G3, R-G1): the invite text holds coach name, class name and a link only; never a child name, progress, or a wa.me link carrying child content.
// Prototype v4 `invite` view message: "Hi! <coach> invites you to join <class> on Parent Plus. Open this link to connect: <link>".
// The text builder does not exist in src yet (ParentLinkCard says "No parent message has been sent"), so the first test looks for it and fails by assertion.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { blocked, ROOT } from '../../helpers';
import { firstWhatsappPhone, whatsappLink } from '../../../../src/outbound/familyWhatsapp';

function walk(dir: string, out: string[] = []): string[] { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p, out); else if (/\.tsx?$/.test(f)) out.push(p); } return out; }
const SRC = walk(join(ROOT, 'src')).map(p => ({ p, t: readFileSync(p, 'utf8') }));

describe('S-13 invite text carries no child content', () => {
  blocked('P43', 'S-13 T12 an invite message builder exists with the v4 wording "invites you to join" and "Open this link to connect"', () => {
    const hit = SRC.filter(f => f.t.includes('invites you to join') && f.t.includes('Open this link to connect'));
    expect(hit.map(f => f.p), 'no source file builds the v4 invite message').not.toEqual([]);
  }, 'V3');
  blocked('P43', 'S-13 T13 the invite message names no child, no progress and no feedback text for any child name in the fixture', () => {
    const hit = SRC.find(f => f.t.includes('invites you to join')); expect(hit, 'invite message builder not built').toBeDefined();
    for (const bad of ['Ria', 'Kabir', 'feedback', 'progress', 'attendance', 'photo']) expect(hit!.t.toLowerCase().includes(`\${${bad.toLowerCase()}`), `invite template interpolates ${bad}`).toBe(false);
  }, 'V3');
  it('S-13 T14 a WhatsApp hand-off needs a real international number: bad numbers and empty messages produce no link, and the first usable number is chosen', () => {
    const msg = 'Hi! Meera invites you to join The Creative Room on Parent Plus. Open this link to connect: https://parentplus.example/join/the-creative-room';
    expect(whatsappLink('+919876500001', msg)).toBe(`https://wa.me/919876500001?text=${encodeURIComponent(msg)}`);
    expect(whatsappLink('9876500001', msg)).toBeNull(); expect(whatsappLink('+919876500001', '   ')).toBeNull();
    expect(firstWhatsappPhone([null, '12345', '+919876500002'])).toBe('+919876500002');
  });
});
