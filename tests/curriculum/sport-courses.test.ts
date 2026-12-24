// P289: the ten sport and movement courses are complete, belong to their own sport, are tagged, and say how to stay safe.
import { describe, expect, it } from 'vitest';
import media from '../../src/library/data/media.json';
import { classifyExpertise, claimError, packGuardErrors, packReleaseState, packSafetyErrors, PACK_MANIFESTS, preGateActivities, preGateTemplates, type AgeBand, type ExpertisePack, type PackCode } from '../../src/curriculum';
import { COURSE_FILES as PACK_LOADERS } from '../support/courses';
import { createPackCache } from '../../src/curriculum/loader';
import { HEADLINES_HI } from '../../src/identity/headlinesHi';
import { swimmingWithPool } from '../../src/curriculum/packs/swimming';

const SPORTS = ['gymnastics', 'football', 'swimming', 'cricket', 'badminton', 'tennis', 'basketball', 'skating', 'martial_arts', 'yoga'] as const;
const OLDER: AgeBand[] = ['6-8', '9-12', '13+'], YOUNGER: AgeBand[] = ['3-5', '6-8', '9-12'], EVERY: AgeBand[] = [...YOUNGER, '13+'];
const BANDS: Record<(typeof SPORTS)[number], AgeBand[]> = { gymnastics: EVERY, football: EVERY, skating: EVERY, martial_arts: EVERY, yoga: EVERY, swimming: OLDER, cricket: EVERY, badminton: EVERY, tennis: EVERY, basketball: EVERY };
// Words that belong to one sport only. A course that uses another sport's word is showing another sport's lesson.
const OWN: Partial<Record<PackCode, RegExp>> = {
  cricket: /\b(cricket|wickets?|batting|bowl(?:s|ing|er)?|stumps?)\b/i, swimming: /\b(swim\w*|kickboard|backstroke|front crawl)\b/i, badminton: /\b(badminton|shuttles?|shuttlecock)\b/i,
  tennis: /\b(tennis|forehand|backhand)\b/i, basketball: /\b(basketball|hoops?|lay-?up)\b/i, football: /\b(football|goalkeeper|toe taps?)\b/i, skating: /\bskat\w*/i, martial_arts: /\b(karate|judo|taekwondo|punch\w*|breakfalls?)\b/i,
};
const strings = (v: unknown): string[] => typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : [];
const itemsOf = (p: ExpertisePack) => [...p.sessionTemplates, ...p.activities];
const pictures = new Map((media as { id: string; subject: string }[]).map(m => [m.id, m.subject]));

// Swimming is read twice: what is published (dry land only) and the whole course with the pool content that waits for a swimming teacher.
describe.each([...SPORTS, 'swimming with pool'] as const)('%s course', name => {
  const held = name === 'swimming with pool', code = held ? 'swimming' : name, landOnly = name === 'swimming';
  const get = async () => (held ? swimmingWithPool : PACK_LOADERS[code]!());
  it('loads without falling back and passes every guard', async () => {
    const p = await get();
    expect(packGuardErrors(p)).toEqual([]); expect(packSafetyErrors(p)).toEqual([]);
    expect((await createPackCache(PACK_LOADERS, { held: () => undefined }).loadResult(code)).fellBack).toBeNull(); // read as if released; the hold has its own test
  });
  it('has at least 8 lesson plans, 20 activities and a month for each age it serves', async () => {
    const p = await get();
    expect(p.sessionTemplates.length).toBeGreaterThanOrEqual(landOnly ? 5 : 8); expect(p.activities.length).toBeGreaterThanOrEqual(landOnly ? 10 : 20);
    expect([...new Set(itemsOf(p).flatMap(x => x.ageBands))].sort()).toEqual([...BANDS[code]].sort());
    const byId = new Map(p.sessionTemplates.map(t => [t.id, t]));
    for (const band of BANDS[code]) {
      const months = p.roadmaps.filter(r => r.ageBands.includes(band)); expect(months.length, band).toBeGreaterThan(0);
      for (const m of months) for (const w of m.weeks) expect(w.templateIds.some(id => byId.get(id)!.ageBands.includes(band)), `${m.id} ${w.theme} ${band}`).toBe(true);
      expect(p.sessionTemplates.filter(t => t.ageBands.includes(band)).length, `${band} lessons`).toBeGreaterThanOrEqual(4);
      expect(p.activities.filter(a => a.ageBands.includes(band)).length, `${band} activities`).toBeGreaterThanOrEqual(8);
    }
  });
  it('gives feedback words for every thing to observe, and lessons observe only those or say what else', async () => {
    const p = await get();
    expect(p.observationDimensions.length).toBeGreaterThanOrEqual(4); expect(p.observationDimensions.length).toBeLessThanOrEqual(6);
    expect((p.feedbackWords ?? []).map(f => f.dimension).sort()).toEqual([...p.observationDimensions].sort());
    for (const f of p.feedbackWords!) { expect(f.words.length).toBeGreaterThanOrEqual(3); for (const w of f.words) { expect(claimError(w), w).toBeNull(); expect(w).not.toMatch(/\b(better than|best in|worst|weak|slowest|score[sd]?|\d+ out of|naturally gifted)\b/i); } }
    for (const t of p.sessionTemplates) expect(t.observe.some(o => p.observationDimensions.includes(o)), t.id).toBe(true);
  });
  it('answers parents, says what to bring and gives growth ideas, with no claim', async () => {
    const p = await get();
    expect(p.parentQuestions?.length ?? 0).toBeGreaterThanOrEqual(5); expect(p.growthIdeas?.length ?? 0).toBeGreaterThanOrEqual(4); expect(p.tips?.length ?? 0).toBeGreaterThanOrEqual(3);
    expect(p.welcomeKit.bring.length).toBeGreaterThanOrEqual(3);
    for (const l of [...p.parentQuestions!, ...p.growthIdeas!, ...p.tips!]) for (const s of [l.title, l.text]) expect(claimError(s), s).toBeNull();
  });
  it('every item says its space, when the coach stops, and warm-up; every lesson cools down', async () => {
    const p = await get();
    for (const a of p.activities) { const s = a.steps.join(' '); expect(s, a.id).toMatch(/Space: .+/); expect(a.preparation.filter(x => x.length > 6).join(' ').length, `${a.id}: V6 cuts longer preparation`).toBeLessThanOrEqual(95); expect(s, a.id).toMatch(/Check it first, then warm up|Check it before everyone settles/); expect(s, a.id).toMatch(/Coach .*stops if .+/); }
    for (const t of p.sessionTemplates) {
      const s = strings(t.stages).join(' '); expect(s, t.id).toMatch(/Space: .+/); expect(s, t.id).toMatch(/Coach .*stops if .+/);
      expect(t.stages[0].kind).toBe('warmup'); expect(t.stages.at(-1)!.kind).toBe('close');
      expect(strings(t.stages.at(-1)).join(' '), t.id).toMatch(/stretch|breath|breathe|lie |rest|slow|walk|still|calm|quiet/i);
    }
  });
  it('is tagged: known specialisations, a place, a picture of its own subject or none', async () => {
    const p = await get(); const known = Object.keys(PACK_MANIFESTS[code].specialisations);
    for (const x of itemsOf(p)) {
      expect(x.tags?.placeTypes?.length, x.id).toBeGreaterThan(0); expect(x.tags!.placeTypes, x.id).not.toContain('online');
      for (const s of x.tags!.specialisations ?? []) expect(known, x.id).toContain(s);
      if (x.tags!.pictureId) expect(pictures.get(x.tags!.pictureId), `${x.id} ${x.tags!.pictureId}`).toBe(code);
      for (const e of x.equipment) if (/pool/.test(e)) expect(x.tags!.placeTypes, x.id).toEqual(['pool']);
    }
    const used = new Set(itemsOf(p).flatMap(x => x.tags?.specialisations ?? []));
    for (const s of known) expect(used.has(s), `${code}: nothing for ${s}`).toBe(true);
  });
  it('never shows another sport', async () => {
    const p = await get();
    const text = strings([p.sessionTemplates, p.activities, p.roadmaps, p.feedbackWords, p.parentQuestions, p.tips, p.growthIdeas, p.welcomeKit, p.faqDefaults, p.copy]).join(' \n ').replace(/gy-a-crab-football|crab football/gi, ''); // a gymnastics game (moving in crab shape), its id is permanent
    for (const [other, words] of Object.entries(OWN)) if (other !== code) expect(text.match(words)?.[0], `${code} mentions ${other}`).toBeUndefined();
  });
  it('has short titles, no repeats and no near-copies', async () => {
    const p = await get(); const items = itemsOf(p);
    for (const x of items) expect(x.title.length, x.title).toBeLessThanOrEqual(30);
    expect(new Set(items.map(x => x.title.toLowerCase())).size).toBe(items.length);
    const bag = (x: unknown) => new Set(strings(x).join(' ').toLowerCase().match(/[a-z]{4,}/g) ?? []);
    const bags = p.activities.map(a => [a.id, bag([a.objective, a.steps.slice(1, -2)])] as const);
    for (let i = 0; i < bags.length; i++) for (let j = i + 1; j < bags.length; j++) {
      const [x, y] = [bags[i][1], bags[j][1]]; const both = [...x].filter(w => y.has(w)).length;
      expect(both / Math.min(x.size, y.size), `${bags[i][0]} ~ ${bags[j][0]}`).toBeLessThan(0.75);
    }
    for (const a of p.activities) expect(a.easier).not.toBe(a.harder);
  });
  it('keeps the draft notice and never says a qualified coach has read it', async () => {
    const p = await get();
    expect(p.review.reviewRequired).toBe(true); expect(packReleaseState(p).notice).toBe(true);
    expect(p.review.reviewer).toMatch(/AI-drafted/); expect(p.review.reviewer).toMatch(/needs qualified human coach review|pending qualified-coach review/);
  });
  it('before age and kit are known, still has a lesson and an idea on open floor or mats', async () => {
    const p = await get();
    // Where the little ones have lessons of their own, that is what an unknown age gets: safe for older children too, never the other way round (pick.ts). Elsewhere one lesson serves every age.
    const own35 = ['gymnastics', 'cricket', 'badminton', 'tennis', 'basketball'].includes(code), all = (x: { ageBands: AgeBand[] }) => (own35 ? x.ageBands.includes('3-5') : BANDS[code].every(b => x.ageBands.includes(b)));
    expect(preGateTemplates(p).filter(all).length).toBeGreaterThan(0);
    expect(preGateActivities(p).filter(all).length).toBeGreaterThan(0);
  });
});

describe('nothing in the water is published before a person has read it (P125, 23 Dec 2026; the founder reads, 24 Dec 2026)', () => {
  it('the whole swimming course is held: its coach gets the general one until it has been read and published', async () => {
    expect(PACK_MANIFESTS.swimming).toHaveProperty('held'); expect((await createPackCache().loadResult('swimming')).pack.code).toBe('general');
    for (const c of SPORTS) if (c !== 'swimming') expect((await createPackCache().loadResult(c)).pack.code, c).toBe(c);
  });
  it('harmless kit nobody named takes no month away (P280 Q280H)', async () => {
    for (const [code, risky] of [['skating', /skate|helmet|guard|mats/], ['football', /^$/], ['swimming', /^$/], ['cricket', /^$/], ['tennis', /^$/]] as const) {
      const p = await PACK_LOADERS[code]!(), basic = [...(p.basicKit ?? []), 'open floor space', 'flat smooth floor'];
      for (const t of p.sessionTemplates) for (const e of t.equipment) if (!risky.test(e) || risky.source === '^$') expect(basic, `${code} ${t.id}`).toContain(e);
    }
  });
  it('the course the app and the database load has no pool item, in kit, place or words', async () => {
    const p = await PACK_LOADERS.swimming!();
    for (const x of itemsOf(p)) { expect(x.equipment.join(' '), x.id).not.toMatch(/pool|kickboard|water/); expect(x.tags!.placeTypes, x.id).not.toContain('pool'); }
    expect(strings([p.sessionTemplates.map(t => t.stages), p.activities]).join(' ')).not.toMatch(/\b(climb in|in the pool|float on|glide)\b/i);
    expect(swimmingWithPool.sessionTemplates.length).toBeGreaterThan(p.sessionTemplates.length);
  });
  it('no text of the published course speaks of being in the water: answers, tips, feedback words, offers and welcome list included (P280)', async () => {
    const p0 = await PACK_LOADERS.swimming!(), { review: _r, keywords: _k, specialisations: _s, ...shown } = p0;
    for (const s of strings({ ...shown, ...{ sessionTemplates: shown.sessionTemplates.map(t => ({ ...t, tags: undefined })), activities: shown.activities.map(a => ({ ...a, tags: undefined })) } }))
      expect(s, s).not.toMatch(/\b(shallow|pool|float\w*|bubbles?|kickboards?|swimsuit|goggles|glid\w+|beginners in|adult at the water for|strokes? (?:group|programme|session)|into the water(?!\?| from it)|in the water|climbs? in|dip\w*|splash\w*)\b/i);
    for (const [en, hi] of HEADLINES_HI.swimming) { expect(p0.copy.headlines).toContainEqual(en); expect(hi.join(' ')).not.toMatch(/तैर|पूल|पानी में/); }
  });
  it('the held pool items name a watcher who only watches, and one adult for four beginners within reach', () => {
    for (const x of itemsOf(swimmingWithPool).filter(i => i.equipment.includes('shallow pool'))) expect(strings(x).join(' '), x.id).toMatch(/only watches/);
  });
});

describe('content review Q280D, 23 Dec 2026: nobody stands in the swing or the landing area', () => {
  const words = async (code: PackCode, id: string) => { const x = itemsOf(await PACK_LOADERS[code]!()).find(i => i.id === id)!; expect(x, id).toBeTruthy(); return strings(x).join(' '); };
  it('every bat item keeps five steps clear on every side', async () => {
    for (const x of itemsOf(await PACK_LOADERS.cricket!()).filter(i => i.equipment.includes('light bat'))) expect(strings(x).join(' '), x.id).toMatch(/nobody closer than five big steps to the batter on any side/);
  });
  it.each([
    ['cricket', 'cr-a-drop-hit', /five big steps in front and to one side/], ['badminton', 'bd-steep-hit', /Nobody stands across the net/], ['badminton', 'bd-half-court-game', /never at a person/], ['badminton', 'bd-a-balloon-rally', /either side of a rope/],
    ['badminton', 'bd-a-clean-court', /two steps back from the rope/], ['tennis', 'tn-a-serve-ladder', /Nobody stands in front of a server/], ['tennis', 'tn-a-backhand-pairs', /Children do not feed from close/], ['tennis', 'tn-a-gate-forehand', /Only the coach feeds/],
    ['basketball', 'bb-a-red-green', /not dribble again/], ['gymnastics', 'gy-low-beam', /mats beside the beam stay empty/], ['gymnastics', 'gy-rolls', /chin on the chest/], ['gymnastics', 'gy-strength', /lift only the hips/],
    ['skating', 'sk-glide', /plough and stop at the line/], ['skating', 'sk-a-glide', /Children never hold each other/], ['martial_arts', 'mr-breakfall', /thick mats/], ['martial_arts', 'mr-a-breakfall', /thick mats/], ['yoga', 'yo-partner', /Nobody lifts, leans on/],
  ] as [PackCode, string, RegExp][])('%s %s', async (code, id, safe) => { expect(await words(code, id)).toMatch(safe); });
  it('a new month teaches the grip before a moving ball or shuttle', async () => {
    for (const [code, grip] of [['cricket', 'cr-grip-stance'], ['badminton', 'bd-grip-balance']] as const) for (const r of (await PACK_LOADERS[code]!()).roadmaps.filter(m => m.ageBands.join() !== '3-5' /* no bat or racket at that age */)) expect(r.weeks.slice(0, 2).flatMap(w => w.templateIds), r.id).toContain(grip);
  });
});

describe('safety review Q280C-SAF, 23 Dec 2026', () => {
  const load = async (code: PackCode) => PACK_LOADERS[code]!();
  it('skating teaches stopping no later than the first glide, on closed ground', async () => {
    const p = await load('skating');
    for (const r of p.roadmaps) { const order = r.weeks.map(w => w.templateIds); const glide = order.findIndex(w => w.includes('sk-glide')); if (glide >= 0) { const stop = order.findIndex(w => w.includes('sk-stop')); expect(stop, r.id).toBeGreaterThanOrEqual(0); expect(stop, r.id).toBeLessThanOrEqual(glide); } }
    for (const x of itemsOf(p).filter(i => i.equipment.includes('skates') && !i.equipment.includes('mats'))) expect(strings(x).join(' '), x.id).toMatch(/closed, flat.*never on a road/);
  });
  it.each(SPORTS)('%s: a water break in every lesson; no eyes shut on one foot, neck circles, partner pulling or handstand picture', async code => {
    const p = await load(code);
    for (const t of p.sessionTemplates) expect(strings(t.stages).join(' '), t.id).toMatch(/Water break .*every 20 minutes/);
    for (const x of itemsOf(p)) { const s = strings(x).join(' '); expect(s, x.id).not.toMatch(/neck (?:and \w+ )?circles|neck, wrist|eyes closed for (?:two|three) counts|holding hands|holding a partner/i); expect(x.tags?.pictureId ?? '', x.id).not.toMatch(/^road\//); }
  });
  it('a month offers no 3 to 5 group a session made only for older children', async () => {
    for (const code of SPORTS) { const p = await load(code); const by = new Map(p.sessionTemplates.map(t => [t.id, t]));
      for (const r of p.roadmaps.filter(m => m.ageBands.includes('3-5'))) for (const id of r.weeks.flatMap(w => w.templateIds)) expect(by.get(id)!.ageBands, `${r.id} ${id}`).toContain('3-5'); }
  });
  it('martial arts: the class promise opens and closes every lesson', async () => {
    for (const t of (await load('martial_arts')).sessionTemplates) { expect(strings(t.stages[0]).join(' '), t.id).toMatch(/never to hurt anyone.*I can say stop/); expect(strings(t.stages.at(-1)).join(' '), t.id).toMatch(/class promise/); }
  });
});

describe('a coach is recognised by their own sport', () => {
  it.each([['Cricket academy', 'cricket'], ['Learn to swim', 'swimming'], ['Swimming for beginners', 'swimming'], ['Badminton evenings', 'badminton'], ['Tennis juniors', 'tennis'], ['Basketball basics', 'basketball'], ['Tennis singles', 'tennis'], ['Football shooting', 'football'],
    ['Table tennis club', 'general'], ['Football juniors', 'football']])('"%s" → %s', (text, code) => expect(classifyExpertise(text).code).toBe(code));
});
