// The drafts for parents switched off while an AI is on: none is made, and none is believed (docs/product/class-listener/CONTRACT.md, decision 27b).
import { expect, it, vi } from 'vitest';
const at = vi.hoisted(() => ({ drafts: null as string | null }));
vi.mock('../../../listener/summary/switch', () => ({ AI_OFF: null, get DRAFTS_OFF() { return at.drafts; } }));
import { summarise } from '../../../listener/summary';
import { gateWith, heard, info } from './support';

const asked = () => summarise(info(), heard('very good mira straight legs', 'mira good balance'), 'groq-feedback', gateWith(r => ({ ok: true, engine: 'x', sent: JSON.stringify(r), ms: 1, left: 1, dropped: [], lines: [{ part: 'parent', child: 'Child A', text: 'Child A good balance', quote: 'Child A good balance', n: 2 }] })).gate);
it('on: there is a draft', async () => { at.drafts = null; expect((await asked()).lines.some(l => l.part === 'parent')).toBe(true); });
it('off: none by the rules, and the one of the AI is listed with the reason', async () => { at.drafts = 'No drafts now.'; const s = await asked(); expect(s.lines.some(l => l.part === 'parent')).toBe(false); expect(s.lines.some(l => l.part === 'child')).toBe(true); expect(s.dropped.map(d => d.why)).toContain('No drafts now.'); });
