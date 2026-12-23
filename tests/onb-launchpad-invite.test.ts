import { expect, it } from 'vitest';
import { whatsappShareLink } from '../src/outbound/familyWhatsapp';
import { inviteMessage } from '../src/onboarding/launchpadModel';

// The R-G2 "invite" label on whatsappShareLink is true only while the invite text is built from the coach and the academy alone.
it('the WhatsApp invite carries only the coach and academy names', () => {
  expect(inviteMessage.length).toBe(2);
  expect(decodeURIComponent(whatsappShareLink(inviteMessage('Test Academy', 'Coach Test'))!.split('text=')[1])).toBe('Coach Test invites you to join Test Academy on Coach Plus, where class updates are shared. Reply here and I will send your invite.');
});
