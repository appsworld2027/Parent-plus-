// The switch put off again: no AI is asked, whichever is chosen, and nothing leaves (docs/product/class-listener/CONTRACT.md, decision 19a). Only the switch is mocked; as it is delivered it stands in left-out.test.ts.
import { expect, it, vi } from 'vitest';
vi.mock('../../../listener/summary/switch', () => ({ AI_OFF: 'Not switched on yet.', DRAFTS_OFF: 'No drafts yet.' }));
import { summarise } from '../../../listener/summary';
import { AI_OFF } from '../../../listener/summary/switch';
import type { AiId, Gate } from '../../../listener/core/types';
import { heard, info } from './support';

const said = heard('very good mira straight legs', 'mira good balance', 'kabir gir gaya', "let's start with the warm up", 'kabir bend your knees');
it('is off, with the reason to show', () => { expect(AI_OFF).toBe('Not switched on yet.'); });
it.each<AiId>(['groq-feedback', 'cloudflare-feedback', 'phone-ai', 'rules'])('%s: the gate is not even looked at, and the rules answer', async ai => {
  const touched: PropertyKey[] = [], gate = new Proxy({}, { get: (_, k) => { touched.push(k); throw new Error('touched'); }, has: (_, k) => { touched.push(k); return false; } }) as Gate, s = await summarise(info({ ai }), said, ai, gate), rules = await summarise(info(), said, 'rules', gate);
  expect(touched).toEqual([]); expect(s.sent).toEqual([]); expect(s.lines).toEqual(rules.lines); expect(s.lines.length).toBeGreaterThan(3); expect(s.lines.every(l => l.by === 'rules')).toBe(true); expect(s.dropped).toEqual(rules.dropped); expect(s.ai).toBe(ai); expect(s.note).toBe(ai === 'rules' ? null : 'Not switched on yet. The fixed rules on this phone wrote this summary.');
});
