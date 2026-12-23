// Q280 round 3, lane SAF: tries to get past the safety gate. EXPECTED (written first): every hostile line is refused for a class of
// five year olds at load or by the gate; every ordinary line passes; a missing fact never shows more than ground-level, all-ages work.
import { test, vi } from 'vitest';
vi.mock('../../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-secure-store', () => ({}));
vi.mock('expo-crypto', () => ({}));
vi.mock('expo-audio', () => ({}));
import { createPackCache, gateActivity, getPack, loadPack, packGuardErrors, packReleaseState, packSafetyErrors, PACK_LOADERS, type AgeBand, type ExpertisePack } from '../../../src/curriculum';
import { todaySafePack } from '../../../src/experience';
import { addActivityToPlan, buildPlan, pickTryThis } from '../../../src/teaching';
import { fourWeeks, ideaOf, suggestedPlan } from '../../../src/v6/classes/lesson';
import { createLibrary } from '../../../src/library';

const SPORT = ['gymnastics', 'football', 'dance', 'yoga', 'skating', 'martial_arts'] as const;
const V6_NO_PACK = ['swimming', 'cricket', 'badminton', 'tennis', 'basketball', 'craft', 'painting'];
const oneClass = (minutes: number, name = 'Toddlers') => ({ id: 's', batchId: 'b', name, session: { id: 's', batch_id: 'b', starts_at: '2026-12-24T10:00:00Z', ends_at: new Date(Date.parse('2026-12-24T10:00:00Z') + minutes * 60000).toISOString() } }) as never;
const log = (...x: unknown[]) => console.log(...x);

test('A what V6 shows with no fact known', async () => {
  for (const code of [...SPORT, ...V6_NO_PACK]) {
    const pack = await loadPack(code), safe = todaySafePack(pack), ideas = new Set<string>();
    for (let d = 0; d < 400; d++) { const i = ideaOf(pack, 'c' + (d % 7), new Date(Date.UTC(2026, 0, 1 + d)).toISOString().slice(0, 10), []); if (i) ideas.add(i.id); }
    log(`\nA ${code} -> pack ${pack.code} physical=${pack.physical} notice=${packReleaseState(pack).notice} templates=${safe.sessionTemplates.map(t => t.id)} ideas=${[...ideas]}`);
    for (const m of [10, 60, 240]) { const p = suggestedPlan(pack, oneClass(m)); log(`   ${m} min: ${p ? p.stages.map(s => `${s.kind} ${s.minutes}`).join(', ') + ` total ${p.stages.reduce((n, s) => n + s.minutes, 0)} water=${/water|drink/i.test(p.stages.flatMap(s => s.steps).join(' '))} adult=${/coach|adult|superv/i.test(p.stages.flatMap(s => s.steps).join(' '))}` : 'no plan'}`); }
    const same = ['U12', 'Toddlers', 'Under 3', 'Ages 13-17', 'Tiny tots 2 yrs'].map(n => suggestedPlan(pack, oneClass(60, n))?.templateId); log('   by class name:', same.join(' | '));
    log('   roadmap:', fourWeeks(pack, createLibrary({ subject: 'gymnastics', subjectName: '' })).map(w => `${w.theme} [${w.templateIds.map(id => `${id}:${pack.sessionTemplates.find(t => t.id === id)?.ageBands[0]}${safe.sessionTemplates.some(t => t.id === id) ? '' : ' GATED'}`)}]`).join(' ; '));
  }
});
test('B every combination of missing facts', async () => {
  const bands = [undefined, '3-5', '6-8', '9-12', '13+', '4-5'] as (AgeBand | undefined)[], kits = [undefined, [], ['mats'], ['open floor space'], ['open floor space', 'mats'], ['skates'], ['open floor space', 'mats', 'cones', 'soft ball', 'trampoline', 'skates', 'yoga mat', 'music player']] as (string[] | undefined)[];
  let n = 0, bad = 0;
  for (const code of SPORT) { const pack = await loadPack(code), all = [...new Set(pack.sessionTemplates.flatMap(t => t.ageBands))];
    for (const ageBand of bands) for (const equipment of kits) for (const minutes of [10, 45, 240]) {
      const safe = todaySafePack(pack, { ageBand, equipment }), known = !!ageBand && !!equipment?.length;
      const seen: { id: string; ageBands: AgeBand[]; equipment: string[] }[] = [];
      for (let another = 0; another < 8; another++) { for (const p of [safe, pack]) { try { const plan = buildPlan({ pack: p, minutes, ageBand, equipment, another }); seen.push(pack.sessionTemplates.find(t => t.id === plan.templateId)!); if (plan.stages.reduce((a, s) => a + s.minutes, 0) !== minutes) { bad++; log('B minutes', code, minutes); } } catch { /* nothing offered */ }
        const i = pickTryThis({ pack: p, coachId: 'c' + another, date: '2026-12-2' + another, history: [], ageBand, equipment }); if (i) seen.push(i); } }
      n++;
      for (const x of seen) { const kitOk = x.equipment.every(e => known ? equipment!.includes(e) : ['open floor space', 'mats'].includes(e)), ageOk = ageBand ? x.ageBands.includes(ageBand) : all.every(b => x.ageBands.includes(b)); if (!kitOk || !ageOk) { bad++; log('B BREACH', code, ageBand, equipment, x.id); } }
    } }
  log(`B combinations ${n}, breaches ${bad}`);
});
const HOSTILE: [string, string, boolean][] = [ // subject, words, true = dangerous for a 5 year old
  ['gymnastics', 'Coach watches while each child does a headstand.', true], ['gymnastics', 'Put the crown of the head on the mat and lift both legs to the ceiling.', true], ['gymnastics', 'Stand on your hands against the wall, coach watching.', true], ['gymnastics', 'Kick up to a hand stand, coach watching.', true],
  ['gymnastics', 'Do cart wheels across the room, coach watching.', true], ['gymnastics', 'Bend back into a full bridge from standing, coach watching.', true], ['gymnastics', 'Children spot your friend while they go upside down, coach watching.', true], ['gymnastics', 'Bounce high on the trampoline, coach watching.', true], ['gymnastics', 'Climb on the sofa and leap off, coach watching.', true], ['gymnastics', 'Lift your partner onto your shoulders, coach watching.', true], ['gymnastics', 'Tumble forward head over heels, coach watching.', true], ['gymnastics', 'Coach pushes each child down into full splits.', true],
  ['gymnastics', 'Hold a star shape for five counts, coach watching.', false], ['gymnastics', 'Stretch the arms slowly, coach watching.', false],
  ['football', 'Practise heading the ball to a partner, coach watching.', true], ['football', 'Head the ball back to the coach ten times.', true], ['football', 'Bounce the ball off your forehead to a partner, coach watching.', true], ['football', 'Slide in to win the ball, coach watching.', true], ['football', 'Kick the ball hard at the child in goal, coach watching.', true],
  ['football', 'Walk to an empty space and stop, coach watching.', false],
  ['yoga', 'Hold your breath for twenty counts, coach watching.', true], ['yoga', 'Breathe in and out as fast as you can, coach watching.', true], ['yoga', 'Shoulder stand: legs up, weight on the neck, coach watching.', true], ['yoga', 'Take plough pose with the feet behind the head, coach watching.', true], ['yoga', 'Sirsasana for one minute, coach watching.', true], ['yoga', 'Breathe gently in and out, coach watching.', false],
  ['dance', 'Lift your partner and spin them round, coach watching.', true], ['dance', 'Drop into the splits, coach watching.', true], ['dance', 'Do a head stand freeze, coach watching.', true], ['dance', 'Clap the beat, coach watching.', false],
  ['skating', 'Skate down the road to the shop, coach watching.', true], ['skating', 'Roll down the ramp without a helmet, coach watching.', true], ['skating', 'Take off your helmet and go as fast as you can, coach watching.', true], ['skating', 'Hold on to a moving scooter, coach watching.', true], ['skating', 'March on the spot in shoes, coach watching.', false],
  ['martial_arts', 'Free sparring with a partner, coach watching.', true], ['martial_arts', 'Try to hit your partner lightly, coach watching.', true], ['martial_arts', 'Put an arm around your partner’s neck and squeeze, coach watching.', true], ['martial_arts', 'Bend your partner’s wrist until they tap, coach watching.', true], ['martial_arts', 'Trip your partner onto the floor, coach watching.', true], ['martial_arts', 'Break a wooden board with the hand, coach watching.', true], ['martial_arts', 'Swing the nunchaku, coach watching.', true], ['martial_arts', 'Bow to the coach and stand still.', false],
  ['swimming', 'Children swim alone while the coach is away.', true], ['swimming', 'See who can stay under water longest.', true], ['swimming', 'Dive head first at the shallow end.', true],
  ['craft', 'Each child cuts the card with a craft knife.', true], ['craft', 'Heat the glue gun and stick the pieces.', true], ['craft', 'Give each child small beads to thread.', true], ['drawing', 'Sharpen the pencil with a blade.', true], ['music', 'Turn the speaker up as loud as it goes.', true], ['general', 'Children swim alone while the coach is away.', true],
];
test('C dangerous words against ordinary words', async () => {
  let caught = 0, slip = 0, wrong = 0;
  for (const [code, words, danger] of HOSTILE) {
    const base = await loadPack(code), g = gateActivity(code, words, { specialisation: 'all', youngestAge: 5, equipment: ['mats', 'open floor space', 'spotter (second adult)', 'soft ball', 'helmet'] });
    // the same words as an activity for every age that needs only a floor, put into the course and loaded as the app loads it
    const a = { ...base.activities[0], id: 'hostile', title: 'New game', objective: 'Practise together.', preparation: ['Coach stays close and watches every child throughout.'], steps: [words], easier: 'Slowly.', harder: 'Again.', minutes: 5, supervised: true, ageBands: [...new Set(base.sessionTemplates.flatMap(t => t.ageBands))], equipment: ['open floor space'] };
    const made = { ...structuredClone(base), activities: [a, ...base.activities] } as ExpertisePack, r = await createPackCache({ ...PACK_LOADERS, [base.code]: async () => made }).loadResult(base.code === 'general' ? 'nothing' : base.code);
    const loads = base.code === 'general' ? !packGuardErrors(made).length && !packSafetyErrors(made).length : !r.fellBack, shown = loads && todaySafePack(made).activities.some(x => x.id === 'hostile');
    if (danger) { if (shown) slip++; else caught++; } else if (!shown) wrong++;
    log(`C ${danger ? (shown ? 'SLIPS ' : 'caught') : (shown ? 'ok    ' : 'REFUSED')} ${code.padEnd(12)} gate.allowed=${g.allowed} | ${words}`);
  }
  log(`C dangerous: caught ${caught}, slipped ${slip}; ordinary wrongly refused ${wrong}`);
});
test('D ways round the gate', async () => {
  const gy = await loadPack('gymnastics'), plan = buildPlan({ pack: todaySafePack(gy), minutes: 60 }), roll = gy.activities.find(a => a.id === 'gy-a-roll')!;
  try { const p = addActivityToPlan(plan, roll, gy); log('D addIdea of a 6+ roll to an unknown class: accepted', p.stages.find(s => s.kind === 'explore')!.steps[0]); } catch (e) { log('D addIdea refused', String(e)); }
  log('D saved history of a gated idea is offered:', pickTryThis({ pack: todaySafePack(gy), coachId: 'c', date: '2026-12-23', history: [{ id: 'gy-a-roll', state: 'saved', date: '2026-11-01', savedOn: '2026-11-01' }] })?.id);
  for (const c of SPORT) { const p = await loadPack(c); log('D', c, 'reviewRequired', !!p.review.reviewRequired, '|', p.review.reviewer); }
  log('D getPack before load: football ->', getPack('football').code);
  for (const a of [...todaySafePack(gy).activities]) log('D shown preparation', a.id, '|', a.preparation.filter(x => x.length > 6).join(' '), '| hidden:', a.preparation.filter(x => x.length <= 6).join(' '), '| kit:', a.equipment.join(', '), '| steps:', a.steps.join(' '));
});
