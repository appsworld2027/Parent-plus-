// How well the marking did (VL-D-09): the three numbers, counted by hand.
import { expect, it, test } from 'vitest';
import { howWell } from '../../admin/voice-lab/doubt/doubts';
import type { Marked } from '../../supabase/functions/_shared/voice-lab/contract';

/** "beam?" is a marked word. */
const marked = (text: string): Marked[] => text.split(' ').map((t, i) => ({ text: t.replace('?', ''), from: i, to: i + 1, timed: 'engine', score: null, state: t.endsWith('?') ? 'doubtful' : 'sure', reasons: t.endsWith('?') ? ['HEARD_DIFFERENTLY'] : [], other: null, name: null }));
test.each([
  // the marking, what was really said, [wrong and marked, wrong and not marked, right and marked for nothing]
  ['one of each', 'Mira? was brave? on the team', 'Mira was grave on the beam', [1, 1, 1]],
  ['all right', 'Mira was brave', 'Mira was brave', [0, 0, 0]],
  ['Hindi', 'मीरा ने आज? अच्छा किया?', 'मीरा ने आज अच्छा खेला', [1, 0, 1]],
  ['Hinglish', 'कबीर ने वाम अब? किया', 'कबीर ने warm up किया', [1, 1, 0]],
  ['an invented word is a wrong word', 'she really? ran', 'she ran', [1, 0, 0]],
  ['a missing word beside a mark was marked, and the mark was not for nothing', 'मैं ठीक? हूँ', 'मैं ठीक नहीं हूँ', [1, 0, 0]],
  ['a missing word without a mark was missed', 'मैं ठीक हूँ', 'मैं ठीक नहीं हूँ', [0, 1, 0]],
  ['one word became two: one wrong word and one missing', 'she so? ran', 'she very very ran', [2, 0, 0]],
  ['capitals and stops are no mistake', 'mira? ran', 'Mira ran.', [0, 0, 1]],
  ['another spelling is a mistake the founder put right', 'Meera? ran', 'Mira ran', [1, 0, 0]],
  ['everything deleted', 'thank you?', '', [1, 1, 0]],
])('%s', (_, a, truth, [wrongMarked, wrongMissed, rightMarked]) => { expect(howWell(marked(a), truth)).toEqual({ wrongMarked, wrongMissed, rightMarked }); });
it('one listener alone marks nothing: a mistake was missed, a right word was not marked for nothing', () => {
  const alone = marked('Mira? was? brave?').map(m => ({ ...m, reasons: ['ONE_LISTENER' as const] })); expect(howWell(alone, 'Mira was grave')).toEqual({ wrongMarked: 0, wrongMissed: 1, rightMarked: 0 });
  alone[2] = { ...alone[2], state: 'noisy', reasons: ['ONE_LISTENER', 'LOUD_NOISE'] as never }; expect(howWell(alone, 'Mira was grave')).toEqual({ wrongMarked: 1, wrongMissed: 0, rightMarked: 0 });
});
