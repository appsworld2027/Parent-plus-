// The two switches as they are delivered: the AI and the drafts for parents are left out (docs/product/class-listener/CONTRACT.md, decision 27). Nothing is mocked here.
import { describe, expect, it, vi } from 'vitest';
import { summarise } from '../../../listener/summary';
import { AI_OFF, DRAFTS_OFF } from '../../../listener/summary/switch';
import type { AiId, Gate } from '../../../listener/core/types';
import { heard, info } from './support';

const PRAISED = heard('very good mira straight legs', 'mira good balance', 'mira ne pehli baar cartwheel kiya', 'kabir gir gaya');
it('both are off, each with a plain reason', () => { expect(AI_OFF).toBe('Left out for now: in our tests it added almost nothing.'); expect(DRAFTS_OFF).toMatch(/^Messages to parents are left out for now: /); });
describe.each<AiId>(['groq-feedback', 'cloudflare-feedback', 'phone-ai'])('an old class that was kept with %s', ai => {
  it('no request leaves, the rules write it, and the note says why', async () => {
    const words = vi.fn(), touched: PropertyKey[] = [], gate = new Proxy({ words } as unknown as Gate, { get: (_, k) => { touched.push(k); return words; } }), s = await summarise(info({ ai }), PRAISED, ai, gate), rules = await summarise(info(), PRAISED, 'rules', gate);
    expect(words).not.toHaveBeenCalled(); expect(touched).toEqual([]); expect(s.sent).toEqual([]); expect(s.lines).toEqual(rules.lines); expect(s.lines.length).toBeGreaterThan(3); expect(s.lines.every(l => l.by === 'rules')).toBe(true); expect(s.note).toBe(`${AI_OFF} The fixed rules on this phone wrote this summary.`); expect(rules.note).toBeNull();
  });
});
it('a child praised at two moments has its lines, and no draft', async () => { const { lines } = await summarise(info(), PRAISED, 'rules', {} as Gate); expect(lines.filter(l => l.part === 'child').map(l => l.child)).toContain('Mira'); expect(lines.filter(l => l.part === 'parent')).toEqual([]); });
