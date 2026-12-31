// The AI switched on, for invented names and adults only (docs/product/class-listener/CONTRACT.md, decision 19a). Only the switch is mocked: it is delivered off (decision 27a), and this is what happens when it goes on again. The answer comes from the real door with a stand-in for the AI service.
import { describe, expect, it, vi } from 'vitest';
// Mocked on: the code stays and stays tested; as it is delivered it is off (left-out.test.ts, CONTRACT.md, decision 27).
vi.mock('../../../listener/summary/switch', () => ({ AI_OFF: null, DRAFTS_OFF: null }));
import { json, lab } from '../../voice-lab/server-support';
import { CLASS_DOOR } from '../../../supabase/functions/_shared/voice-lab/class';
import { summarise } from '../../../listener/summary';
import { AI_OFF } from '../../../listener/summary/switch';
import type { AiId, ClassSummaryAnswer, ClassSummaryRequest, Gate } from '../../../listener/core/types';
import { gateWith, heard, info, noGate } from './support';

const CLOUD = ['groq-feedback', 'cloudflare-feedback'] as const satisfies readonly AiId[];
const GOOD = ['very good mira straight legs', 'mira good balance', 'everybody did the balance beam very well'], HARM = ['kabir gir gaya', 'rehan is crying', 'zoya pushed rehan', 'anaya is bleeding'], STRANGE = ['zoravar very good jump', 'very good mylo', 'अंकित ने बहुत अच्छा किया'];
const said = heard(...GOOD, ...HARM, ...STRANGE), of = info({ name: 'Mira and friends', plan: 'help kabir with cartwheel, balance beam' });
const rulesOnly = () => summarise(of, said, 'rules', noGate.gate);

it('is mocked on', () => { expect(AI_OFF).toBeNull(); });
it('the fixed rules, which stay the default, do not even look at the gate', async () => {
  const touched: PropertyKey[] = [], gate = new Proxy({}, { get: (_, k) => { touched.push(k); throw new Error('touched'); }, has: (_, k) => { touched.push(k); return false; } }) as Gate, s = await summarise(of, said, 'rules', gate);
  expect(touched).toEqual([]); expect(s.sent).toEqual([]); expect(s.note).toBeNull(); expect(s.lines.length).toBeGreaterThan(3);
});
describe.each(CLOUD)('%s, chosen', ai => {
  /** The phone, the real door behind it, and what reached the service in the end. */
  async function whole() {
    const seen: ClassSummaryRequest[] = [], w = lab({ answer: () => json({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ lines: [{ part: 'child', child: 'Child A', text: 'Child A kept straight legs.', quote: 'Child A straight legs', n: 1 }] }) } }] }) });
    const gate = { ...noGate.gate, words: async (r: ClassSummaryRequest) => { seen.push(r); return (await w.ask(CLASS_DOOR, r)).body as ClassSummaryAnswer; } };
    return { seen, w, s: await summarise(of, said, ai, gate) };
  }
  it('one request, and in it only the picked passages: no listed name, no stranger, no sign of harm, no sound', async () => {
    const { seen, w } = await whole(); expect(seen).toHaveLength(1); expect(w.caught).toHaveLength(1);
    expect(seen[0].passages.map(p => p.text)).toEqual(['very good Child A straight legs', 'Child A good balance', 'everybody did the balance beam very well']); expect(seen[0]).toMatchObject({ engine: ai, subject: '', plan: 'balance beam', children: ['Child A'] });
    for (const out of [JSON.stringify(seen[0]), JSON.stringify(JSON.parse(String(w.caught[0].body)).messages.filter((m: { role: string }) => m.role === 'user'))]) expect(out).not.toMatch(/mira|kabir|anaya|rehan|zoya|priya|sharma|zoravar|mylo|अंकित|gir gaya|crying|pushed|bleeding|RIFF|base64/i);
  });
  it('what "See what was sent" shows is the exact text that reached the service', async () => { const { s, w } = await whole(); expect(s.sent).toHaveLength(1); expect(s.sent[0].body).toBe(w.caught[0].body); });
  it('its line comes back with the name, and the moments stay those of the rules', async () => {
    const { s } = await whole(), important = (x: typeof s) => x.lines.filter(l => l.part === 'important').map(({ id: _, ...l }) => l); expect(s.lines.filter(l => l.by === 'ai').map(l => [l.child, l.text])).toEqual([['Mira', 'mira straight legs']]); expect(important(s)).toEqual(important(await rulesOnly())); expect(important(s).length).toBeGreaterThan(2); expect(s.note).toBeNull();
  });
  it.each([['SIGN_IN', /not signed in/], ['NOT_ADMIN', /may not ask/], ['OFFLINE', /no connection/], ['LIMIT', /used up/]])('%s: the whole summary of the rules, with a note', async (code, why) => {
    const s = await summarise(of, said, ai, gateWith({ ok: false, code }).gate), rules = await rulesOnly(); expect(s.lines).toEqual(rules.lines); expect(s.dropped).toEqual(rules.dropped); expect(s.note).toMatch(why); expect(s.note).toMatch(/fixed rules on this phone wrote/);
  });
  it('nothing is fit to leave: no request', async () => { const words = vi.fn(), s = await summarise(of, heard(...HARM, ...STRANGE), ai, { ...noGate.gate, words } as Gate); expect(words).not.toHaveBeenCalled(); expect(s.sent).toEqual([]); expect(s.note).toMatch(/Nothing in this class was fit/); });
});
