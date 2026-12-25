// Lane P203 (04-EXPERTISE-PACKS section 5 and 6, items 4 and 5): a content read of all fifteen packs, kept as a test.
// (1) No outcome promises or boasts, (2) no brand, player, platform or exam-board names, (3) every activity and every session
// template of a physical pack says in words that the coach supervises (the `supervised` flag alone is invisible to a reader).
// The words are checked on the shown text; keywords and specialisations (matching labels) are not shown and are excluded.
import { describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, packGuardErrors } from '../../src/curriculum';
import { COURSE_FILES as PACK_LOADERS } from '../support/courses';
/** The course file itself, also when the course is held back in the app. */
const loadPack = (c: keyof typeof PACK_LOADERS) => PACK_LOADERS[c]!();

const strings = (v: unknown, out: string[] = []): string[] => { if (typeof v === 'string') out.push(v); else if (Array.isArray(v)) v.forEach(x => strings(x, out)); else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => k !== 'tags' && strings(x, out)) /* tags are matching labels, not shown */; return out; };
const OUTCOME = /\b(will|guarantee\w*|ensur\w+|boost\w*|improv\w+|proven|champion\w*|topper|make your child|results?)\b/i;
const BRAND = /\b(lego|youtube|spotify|disney|pokemon|pokémon|minecraft|roblox|mickey|barbie|marvel|spider-?man|batman|doraemon|chhota bheem|peppa|nike|adidas|puma|fifa|messi|ronaldo|kohli|dhoni|ipl|mozart|beethoven|twinkle twinkle|baby shark|happy birthday|jolly phonics|kumon|rubik|lichess|chess\.com|stockfish|carlsen|yamaha|casio|google|whatsapp|instagram|tiktok|duolingo|byju|vedantu|unacademy|cbse|icse|ncert|abrsm|olympiad|jee|neet)\b/i;
const SUPERVISION = /\b(coach|adult|supervis\w+|spotter|helper)\b/i;

describe('P203 pack content review: all fifteen packs', () => {
  for (const code of ALL_PACK_CODES) {
    it(`${code}: passes the guards, makes no outcome promise, names no brand`, async () => {
      const p = await loadPack(code);
      expect(packGuardErrors(p), code).toEqual([]);
      const { keywords: _k, specialisations: _s, review: _r, ...shown } = p;
      for (const s of strings(shown)) { expect(s, `${code}: ${s}`).not.toMatch(OUTCOME); expect(s, `${code}: ${s}`).not.toMatch(BRAND); }
    });
  }
  it('every activity and session template of a physical pack says the coach supervises', async () => {
    const physical = (await Promise.all(ALL_PACK_CODES.map(c => loadPack(c)))).filter(p => p.physical);
    expect(physical.map(p => p.code).sort()).toEqual(['badminton', 'basketball', 'cricket', 'dance', 'football', 'gymnastics', 'martial_arts', 'skating', 'swimming', 'tennis', 'yoga']);
    for (const p of physical) {
      for (const a of p.activities) expect(SUPERVISION.test(strings([a.preparation, a.steps]).join(' ')), `${p.code} activity ${a.id}`).toBe(true);
      for (const t of p.sessionTemplates) expect(SUPERVISION.test(strings(t.stages).join(' ')), `${p.code} template ${t.id}`).toBe(true);
    }
  });
  it('the guard itself rejects a physical pack whose activity lacks supervision wording', async () => {
    const p = structuredClone(await loadPack('football')); p.activities[0] = { ...p.activities[0], preparation: ['Cones'], steps: ['Run around.'] };
    expect(packGuardErrors(p).join(' ')).toMatch(/supervis/i);
    const q = structuredClone(await loadPack('football')); q.sessionTemplates[0] = { ...q.sessionTemplates[0], stages: q.sessionTemplates[0].stages.map(s => ({ ...s, steps: ['Run around.'] })) };
    expect(packGuardErrors(q).join(' ')).toMatch(/supervis/i);
  });
});
