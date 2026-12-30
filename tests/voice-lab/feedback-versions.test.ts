// The prompt editor's own rules: which version a text is, and what two texts do not share (VL-E-09, VL-E-11, VL-E-12).
import { expect, it } from 'vitest';
import { differences, NOT_SAVED, promptOf, toSend } from '../../admin/voice-lab/feedback/prompts';
import { withoutSecrets } from '../../supabase/functions/voice-lab/counted';
import { mayUsePrompt } from '../../supabase/functions/voice-lab/prompt';

const versions = [{ id: 'v1', name: 'Short', instruction: 'Be short.\nBe kind.', at: '' }, { id: 'v2', name: 'Long', instruction: 'Be long.', at: '' }];
it('what a text is, is found by comparing texts', () => {
  expect(promptOf('Original text', 'Original text', versions)).toEqual({ id: null, name: 'Original' }); expect(promptOf('Be short.\nBe kind.', 'Original text', versions)).toEqual({ id: 'v1', name: 'Short' }); expect(promptOf('Be short.', 'Original text', versions)).toEqual({ id: null, name: NOT_SAVED }); expect(promptOf('Original text ', 'Original text', versions).name).toBe(NOT_SAVED);
  expect(promptOf('Be short.\r\nBe kind.', 'Original text', versions).id).toBe('v1'); expect(toSend('Original text', 'Original text')).toBeNull(); expect(toSend('Mine', 'Original text')).toBe('Mine');
});
it('the differences of two texts, and both texts can be read out of them', () => {
  const one = 'Be warm and short.\nNever write a score.', two = 'Be warm, kind and short.\nNever write a rank or a score.', d = differences(one, two);
  expect(d.filter(p => p.is !== 'in').map(p => p.text).join('')).toBe(one); expect(d.filter(p => p.is !== 'out').map(p => p.text).join('')).toBe(two); expect(d.some(p => p.is === 'in' && p.text.includes('kind'))).toBe(true); expect(d.some(p => p.is === 'same' && p.text.includes('Never write'))).toBe(true);
  expect(differences(one, one)).toEqual([{ is: 'same', text: one }]); expect(differences('', 'a b')).toEqual([{ is: 'in', text: 'a b' }]); expect(differences('a', '')).toEqual([{ is: 'out', text: 'a' }]); expect(differences('', '')).toEqual([]);
});
it('two long prompts are compared in a moment', () => { const words = Array.from({ length: 1500 }, (_, i) => `w${i % 97}`), other = words.map((w, i) => (i % 7 ? w : 'new')); const t = Date.now(), d = differences(words.join(' '), other.join(' ')); expect(Date.now() - t).toBeLessThan(2000); expect(d.filter(p => p.is !== 'in').map(p => p.text).join('')).toBe(words.join(' ')); });
it('changed words next to each other are one change: a space both texts have does not tear them apart', () => {
  expect(differences('Say one short thing now.', 'Say two long lines now.')).toEqual([{ is: 'same', text: 'Say ' }, { is: 'out', text: 'one short thing' }, { is: 'in', text: 'two long lines' }, { is: 'same', text: ' now.' }]);
  const one = 'a b\n\nc d e', two = 'x y\n\nz d f', d = differences(one, two); expect(d.filter(p => p.is !== 'in').map(p => p.text).join('')).toBe(one); expect(d.filter(p => p.is !== 'out').map(p => p.text).join('')).toBe(two);
});
// Speed is measured here because this file runs in a process of its own (CALCULATING in vitest.config.mts).
it('a long text without spaces is answered at once', () => { for (const t of ['a'.repeat(8000), 'a.'.repeat(4000), 'a1'.repeat(4000), 'कa'.repeat(4000), 'Aa'.repeat(4000), 'x.com/'.repeat(1300), '1.1.'.repeat(2000)]) { const began = performance.now(); mayUsePrompt(t, ['Mira', 'Kabir']); expect(performance.now() - began, t.slice(0, 6)).toBeLessThan(1500); } });
it('an answer full of strokes is cleared of keys at once', () => { const began = performance.now(); withoutSecrets({ GROQ_API_KEY: 'cf/to+ken"a.b' }, '\\'.repeat(200_000)); expect(performance.now() - began).toBeLessThan(1500); });
