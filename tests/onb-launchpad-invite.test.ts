import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { whatsappShareLink } from '../src/outbound/familyWhatsapp';
import { inviteMessage } from '../src/onboarding/launchpadModel';

// The R-G2 "invite" label on whatsappShareLink is true only while the invite text is built from the coach and the academy alone.
it('the WhatsApp invite carries only the coach and academy names', () => {
  expect(inviteMessage.length).toBe(2);
  expect(decodeURIComponent(whatsappShareLink(inviteMessage('Test Academy', 'Coach Test'))!.split('text=')[1])).toBe('Coach Test invites you to join Test Academy on Coach Plus, where class updates are shared. Reply here and I will send your invite.');
});
it('M4: only the launchpad opens a WhatsApp share, and only with the invite text', () => {
  const files = readdirSync('src', { recursive: true }).map(String).filter(f => /\.[jt]sx?$/.test(f)).map(f => ({ f: f.replaceAll('\\', '/'), text: readFileSync(join('src', f), 'utf8') }));
  expect(files.filter(x => x.text.includes('whatsappShareLink')).map(x => x.f).sort()).toEqual(['onboarding/Launchpad.tsx', 'outbound/familyWhatsapp.ts']);
  const uses = files.find(x => x.f === 'onboarding/Launchpad.tsx')!.text.match(/whatsappShareLink\([^;]*/g); expect(uses).toEqual(['whatsappShareLink(inviteMessage(academyName, coachName))']);
});
