// The privacy label of an option, one text for the tabs a, b and e (CONTRACT.md section 1).
import { expect, it } from 'vitest';
import { privacy } from '../../admin/voice-lab/ui.ts';
import { OPTIONS } from '../../testing/voice-lab/support/samples.ts';

const of = (id: string) => OPTIONS.options.find(o => o.option.id === id)!.option;
it('feedback with a service: words and inputs go to our server, names hidden before an AI, the sound stays', () => { expect(privacy(of('groq-feedback'))).toBe('Your words and your inputs go to our server. It hides the names before an AI is asked, and keeps nothing. The sound stays.'); });
it('feedback without a service: nothing leaves', () => { expect(privacy({ ...of('groq-feedback'), place: 'phone', service: null, sound: 'stays' })).toBe('Nothing leaves this phone.'); });
it('recorders and engines say where the sound goes', () => { const w = of('groq-whisper'); expect([privacy(w), privacy({ ...w, sound: 'stays' }), privacy({ ...w, sound: 'may-leave' })]).toEqual(['Sound leaves this phone', 'Sound stays on this phone', 'Sound may leave this phone']); });
