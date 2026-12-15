// W2.15 Performance gates (docs/engineering/coach-v4plus/ARCHITECTURE.md section 17; BUILD-PLAN W2.15).
// Times every W0/W1 engine on a generated worst-case coach: 20 batches × 28 days (the batch limit in section 17), three
// sessions a week each, mixed lengths, tight gaps, overlaps, holidays and a long Try This history. Fictional data only.
//
// Budget: each engine call < 50 ms (ENGINE_BUDGET_MS). CI margin: CI_MARGIN = 2, so the assertion is < 100 ms on the
// median of 7 timed runs after 2 warm-up runs. Why ×2: GitHub runners are up to ~2× slower than the sandbox; ×2 stays
// stable there and still fails an engine at 3× the budget.
// History: on 13 Dec schedule observations (~140–155 ms) and context + feed (~157–166 ms) exceeded the 50 ms budget and
// passed only under a ×4 margin; CI browserless-report failed one unnamed test on 7c956977 (most likely this
// one: it passes locally, and the log does not name the test). Cause: localParts (src/classes/model.ts) built
// a new Intl.DateTimeFormat per call. W2.15 (14 Dec) caches one formatter per time zone: now ~10 ms and ~12 ms. Measured
// timings are printed so a PR can quote them.
// A new engine adds its case here in the same PR (AI-BUILD-LOOP.md step 7).
import { describe, expect, it } from 'vitest';
import { createTracker, pageStats } from '../../src/analytics';
import { getPack, classifyExpertise, resolveCurriculum } from '../../src/curriculum';
import { ask as faqAsk, draftErrors as faqDraftErrors, FAQ_INTENTS } from '../../src/faq';
import { buildContext, composeFeed, runFirstValue } from '../../src/experience';
import { activityArt, AVATAR_STYLES, avatarArt } from '../../src/identity/avatars/parts';
import { V4_THEME } from '../../src/identity';
import { ASSET_KINDS, brochurePdf, preparePhoto, qrMatrix, qrPng, renderAsset, welcomeKitPdf } from '../../src/creative';
import { coachingGlance, dataInsights, milestones, scheduleObservations, timeSavedEstimate } from '../../src/insights';
import { previewChange } from '../../src/classes/previewChange';
import { replacementSlots } from '../../src/classes/replacementSlots';
import { scheduleChangeModel } from '../../src/classes/scheduleChangeModelV4plus';
import { overviewModel } from '../../src/insights/overview';
import { derivePersona } from '../../src/persona';
import { learnerTokens, validatePublic } from '../../src/coachpage/validate';
import { rankByPreference } from '../../src/experience/preferences';
import { feedbackWorkspace } from '../../src/observations/chips';
import { homePractice, weeklySuggestions } from '../../src/learning';
import { groupTextError, safeParentPreview, weeklyPlanView } from '../../src/learning/familyView';
import type { PreviewItem } from '../../src/learning';
import { buildPlan, buildRoadmap, continueRoadmap, nextSession, nextSuggestion, pickTryThis, safePlan, safeTryThis, type IdeaHistory } from '../../src/teaching';
import { compareFees, currentSetup, freeWindows, onlineNotSuggested, opportunities, simulate, trialConcept } from '../../src/possibilities';
import { batchComparison, draftFromPersona, roadmapRowPlan, studioIdea, studioPlan, weekdayBars } from '../../src/space';
import { approveRoadmapPath, programmeSummary } from '../../src/teachingpath/bridge';
import { emptyPath } from '../../src/teachingpath/path';
import { SHARE_FORMATS, shareText } from '../../src/sharing';
import { addDays, batch, NOW, TZ, weekly } from './fixtures';
import { CTX, jpegWithExif, publishedSnap } from './creative-fixtures';
import type { ClassSession } from '../../src/classes/model';

export const ENGINE_BUDGET_MS = 50;
export const CI_MARGIN = 2;
const LIMIT = ENGINE_BUDGET_MS * CI_MARGIN;

const NAMES = ['Little Strokes', 'Sketching Juniors', 'Drawing Club', 'Jolly Phonics', 'Tumble Tots Gym', 'Watercolour Weekend', 'Chess Minis', 'Story Circle'];
const DAY_SETS = [[1, 3, 5], [2, 4, 6], [1, 4, 6], [0, 2, 5], [3, 5, 6]];
const batches = Array.from({ length: 20 }, (_, i) => batch(`b${i + 1}`, `${NAMES[i % NAMES.length]} ${i + 1}`));
const sessions: ClassSession[] = batches.flatMap((b, i) => {
  const hour = 7 + (i % 13); // 07:00–19:00, so some batches share an hour (overlaps) and some sit back to back (tight gaps)
  const minutes = [30, 45, 60, 90][i % 4];
  return weekly(b.id, DAY_SETS[i % DAY_SETS.length], `${String(hour).padStart(2, '0')}:${i % 2 ? '30' : '00'}`, minutes, '2026-12-14', 28);
});
const holidays = Array.from({ length: 10 }, (_, i) => ({ on_date: addDays('2026-12-14', i * 9), name: `Holiday ${i + 1}` }));
const history: IdeaHistory = Array.from({ length: 60 }, (_, i) => ({ id: `idea-${i}`, state: 'shown' as const, date: addDays('2026-10-01', i) }));
const drawing = getPack('drawing');
const persona = derivePersona({ profileName: 'Ananya Rao', batches });
const schedule = { batches, sessions, now: NOW, timezone: TZ };
const FAQ_FACTS = { published: true, coachName: 'Ananya', subjects: ['Drawing'], feeNote: '₹1,500 a month', days: ['Mon'], times: ['4:00 PM'] };
const FAQ_QUESTIONS = Array.from({ length: 64 }, (_, i) => `${['Timmings for the weekendd batchs pleese?', 'Fees kitni hai aur kab se shuru hoga mahine ka?', 'Qwertyuiop asdfghjkl zxcvbnm lorem ipsumm dolorr?', 'Can my 5-year-old daughter join the evening batch?'][i % 4]} ${FAQ_INTENTS[i % FAQ_INTENTS.length]}`);
// W3.0 (L5): the public-page validator over five fields (one at the 600-character limit) against a 500-learner roster.
const roster500 = Array.from({ length: 500 }, (_, i) => `Learner${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + ((i * 7) % 26))} Surname${i}`);
const pageFields = ['Clay modelling', 'Weekend clay classes for young children, taught my way. '.repeat(10).slice(0, 600), '4 to 7', 'Fictional Area', 'Fictional 1500 per month'];
const pageRows = Array.from({ length: 365 }, (_, i) => ({ day: addDays('2025-12-15', i), views: i, requests: i % 3, questions: Object.fromEntries(['fees', 'timings', 'age', 'location', 'trial', 'batch', 'a', 'b', 'c', 'd', 'e', 'other'].map((k, j) => [k, i + j])) }));
const perfRoadmap = buildRoadmap({ pack: drawing, batchId: 'b1', sessions, now: NOW, timezone: TZ });

function median(fn: () => unknown): number {
  for (let i = 0; i < 2; i++) fn();
  const runs: number[] = [];
  for (let i = 0; i < 7; i++) { const t = performance.now(); fn(); runs.push(performance.now() - t); }
  runs.sort((a, b) => a - b);
  return runs[3];
}

// L11 fixture: 400 fictional children (two-part made-up names), 2,000 preview items spread across them.
const perfKids = Array.from({ length: 400 }, (_, i) => ({ id: `k${i}`, name: `Ri${String.fromCharCode(97 + (i % 26))}a Sha${String.fromCharCode(97 + Math.floor(i / 26) % 26)}ma` }));
const perfItems: PreviewItem[] = Array.from({ length: 2000 }, (_, i) => ({ childId: `k${i % 400}`, kind: i % 3 ? 'feedback' : 'theme', channel: 'in_app', approved: i % 4 !== 0, text: `Calm lines and loops today, note ${i}.` }));
const cases: [string, () => unknown][] = [
  ['public page validator (5 fields, 500 learners)', () => { const ctx = { learnerTokens: learnerTokens(roster500), coachIdentity: '' }; return pageFields.map(t => validatePublic(t, ctx)); }],
  ['persona (derivePersona)', () => derivePersona({ profileName: 'Ananya Rao', batches })],
  ['classifier ×20 batch names', () => batches.map(b => classifyExpertise(b.name))],
  ['schedule observations', () => scheduleObservations({ ...schedule, holidays })],
  ['glance', () => coachingGlance(schedule)],
  ['next session', () => nextSession(sessions, NOW)],
  ['planner (90 min)', () => buildPlan({ pack: drawing, minutes: 90 })],
  ['Try This (60-day history)', () => pickTryThis({ pack: drawing, coachId: 'coach-perf', date: '2026-12-14', history })],
  ['roadmap (28 days)', () => buildRoadmap({ pack: drawing, batchId: 'b1', sessions, now: NOW, timezone: TZ })],
  // W2.4 / W2.7 / W2.8 (lane L2): studio rules, teaching path bridge, page draft prefill.
  ['studio plan (gymnastics, gated, 90 min)', () => studioPlan({ pack: getPack('gymnastics'), minutes: 90, another: 3 })],
  ['studio Try This (gated, 60-day history)', () => studioIdea({ pack: getPack('gymnastics'), coachId: 'coach-perf', date: '2026-12-14', history })],
  ['roadmap row → plan (every session)', () => { const r = buildRoadmap({ pack: drawing, batchId: 'b1', sessions, now: NOW, timezone: TZ }); return r.weeks.flatMap(w => w.sessions).map(x => roadmapRowPlan(r, x.sessionId, drawing)); }],
  ['insights rows (bars + comparison, 20 batches)', () => { const g = coachingGlance(schedule); return [weekdayBars(g), batchComparison(g)]; }],
  ['roadmap approval → teaching path + summary', () => { const r = buildRoadmap({ pack: drawing, batchId: 'b1', sessions, now: NOW, timezone: TZ }); return programmeSummary(approveRoadmapPath(emptyPath('b1'), r, drawing, NOW).path); }],
  ['page draft prefill', () => draftFromPersona(persona, drawing, { ageBand: '6-8', ownWords: 'Small calm classes.' })],
  ['context + Today feed', () => composeFeed(buildContext({
    coachId: 'coach-perf', persona, now: NOW, timezone: TZ, batches, sessions, holidays, studentCount: 400,
    behaviour: { opened: [], dismissed: [], ideas: history }, operational: [], page: 'draft',
  }))],
  // L1 (W2.12/W2.14): the heaviest new composer paths (stage hero during class, urgent work, travel; owner team card), one
  // feed per timed call; W2.1 avatar and activity art for every launch pack prop × style. Measured 14 Dec: 15.3, 13.3, 0.05 ms.
  ['context + Today feed: home tutor, class time, urgent work', () => composeFeed(buildContext({
    coachId: 'coach-perf', persona, now: new Date('2026-12-14T03:45:00Z'), timezone: TZ, batches, sessions, holidays, studentCount: 400, declaredCoachType: 'home_tutor',
    behaviour: { opened: [], dismissed: [], ideas: history }, operational: [{ kind: 'attendance_unmarked', count: 3 }], page: 'shared',
  }))],
  ['context + Today feed: academy owner with staff', () => composeFeed(buildContext({
    coachId: 'coach-perf', persona: derivePersona({ profileName: 'Ananya Rao', batches, role: 'owner', hasStaff: true }), now: NOW, timezone: TZ, batches, sessions,
    holidays, studentCount: 400, behaviour: { opened: [], dismissed: [], ideas: history }, operational: [], page: 'draft',
  }))],
  ['avatar + activity art (4 packs × 3 styles × props)', () => ['drawing', 'phonetics', 'gymnastics', 'general'].flatMap(code =>
    getPack(code as 'drawing').avatarProps.flatMap(prop => [activityArt({ prop, accent: '#F5C6A2' }), ...AVATAR_STYLES.map(style => avatarArt({ style, prop, accent: '#F5C6A2' }))]))],
  // L3 (W4, P129): preference ranking, feedback workspace, home practice and weekly plan, once per batch (20 batches).
  ['W4 preference ranking ×20 (all pack ideas, 60-day history)', () => batches.map(() => rankByPreference(['drawing', 'phonetics', 'gymnastics', 'general'].flatMap(c => getPack(c as 'drawing').activities), history, '2026-12-14'))],
  ['W4 feedback workspace + home practice + weekly plan ×20', () => batches.map(b => { const plan = buildPlan({ pack: drawing, minutes: 60, batchId: b.id });
    return [feedbackWorkspace(drawing, plan), homePractice(plan, drawing), weeklySuggestions({ weekStart: '2026-12-14', pack: drawing, newFamilies: true, hasChildren: true, roster: [] })]; })],
  // L11 (W4, P139): Feedback studio view-models: coach-side parent preview for one child among 400 (2,000 items, name
  // checks per item), weekly plan with the group-text name check ×20, and the name check on a 1,000-character group text.
  ['W4 L11 parent preview (400 children, 2,000 items)', () => safeParentPreview('k7', perfItems, 'connected', perfKids)],
  ['W4 L11 weekly plan view ×20 (400 child names)', () => batches.map(() => weeklyPlanView({ weekStart: '2026-12-14', pack: drawing, newFamilies: true, hasChildren: true, roster: perfKids.map(k => k.name) }, perfKids.map(k => k.name)))],
  ['W4 L11 group text check (1,000 characters, 400 names)', () => groupTextError('We explored calm lines and big loops. '.repeat(27), perfKids.map(k => k.name))],
  // W2.11 (lane L4): curriculum contract and Pipeline A. With no IO stage injected, runFirstValue runs synchronously.
  // G+1 safety gate (lane L4): gated and known-kit paths on the physical pack.
  ['safety gate: plan + Try This, gymnastics gated and 6-8 with kit', () => { const gym = getPack('gymnastics'); return [
    safePlan({ pack: gym, minutes: 60 }), safePlan({ pack: gym, minutes: 60, ageBand: '6-8', equipment: ['open floor space', 'mats'] }),
    safeTryThis({ pack: gym, coachId: 'coach-perf', date: '2026-12-14', history }), safeTryThis({ pack: gym, coachId: 'coach-perf', date: '2026-12-14', history, ageBand: '6-8', equipment: ['open floor space', 'mats'] })]; }],
  // W5 (lane L4): product analytics, 1,000 events through validation, sampling and batching.
  ['analytics tracker (1,000 events)', () => { const t = createTracker({ send: () => {}, batchSize: 50, sampleRate: 0.5 }); for (let i = 0; i < 1000; i++) t.track({ event: 'card_opened', coachId: `00000000-0000-4000-8000-${String(i % 40).padStart(12, '0')}`, pack: 'drawing', card: 'tryThis' }); t.flush(); return t.stats(); }],
  ['resolveCurriculum (all inputs)', () => resolveCurriculum({ discipline: 'drawing', ageBand: '6-8', level: 'beginner', minutes: 60, perWeek: 3 })],
  ['Pipeline A (runFirstValue, no IO stage)', () => runFirstValue({ batchId: 'b1', context: {
    coachId: 'coach-perf', persona, now: NOW, timezone: TZ, batches, sessions, holidays, studentCount: 400,
    behaviour: { opened: [], dismissed: [], ideas: history }, operational: [], page: 'none' } })],
  // W3.3 (lane L8): FAQ intent match + answer (10.05 "< 50 ms per question"). 64 questions in ONE timed call (long, typo-heavy,
  // unknown words take the slowest fuzzy path), so each question is far inside the per-question budget.
  ['FAQ ask ×64 questions (match + answer)', () => FAQ_QUESTIONS.map(q => faqAsk(q, FAQ_FACTS))],
  // W3.3 slice 2 (lane L8): editor pre-check, the page validator over three answers at the 300-character limit.
  ['FAQ editor draftErrors (3 answers × 300 chars)', () => faqDraftErrors({ fees: 'Fictional 1500 per month, paid at the start. '.repeat(8).slice(0, 300), seats: 'Ask about seats in the evening batch. '.repeat(9).slice(0, 300), bring: 'A pencil, an eraser and an apron. '.repeat(10).slice(0, 300) })],
  // L6 (W4): Growth Engine and teaching continuity.
  ['free windows (6.01)', () => freeWindows(schedule)],
  ['opportunities (6.02–6.09)', () => opportunities(drawing, freeWindows(schedule), { month: 4 })],
  ['simulator + current setup (7.01–7.07)', () => simulate(currentSetup({ schedule }).assumptions)],
  // L4b (W4 UI): everything the Growth studio and simulator screens compute per render (6.01–6.10, 7.01–7.07).
  ['growth studio + simulator screen data (6.01–7.07)', () => { const ws = freeWindows(schedule); const a = currentSetup({ schedule }).assumptions;
    return [opportunities(drawing, ws, { month: 4 }), trialConcept(drawing), onlineNotSuggested(drawing), simulate(a), compareFees(a, [a.feePerMonth, a.feePerMonth + 500, a.feePerMonth - 500])]; }],
  // L4b (10.14): page aggregates over a year of daily rows with 12 question keys each (more than the 28-day window reads).
  ['page aggregates (10.14, 365 daily rows)', () => pageStats(pageRows, { today: '2026-12-14' })],
  ['next suggestion (11.12)', () => nextSuggestion({ pack: drawing, minutes: 60, roadmap: perfRoadmap, sessionId: perfRoadmap.weeks[1].sessions[0]?.sessionId })],
  ['continue roadmap (13.09)', () => continueRoadmap({ previous: perfRoadmap, taughtSessionIds: perfRoadmap.weeks[0].sessions.map(s => s.sessionId), pack: drawing, sessions, now: NOW, timezone: TZ })],
  // W3.4/W3.5 (lane L9): Creative & Asset Engine. All six templates (three carry the page QR), the QR matrix, and a QR PNG.
  ['creative: all 6 assets (renderAsset)', () => ASSET_KINDS.map(k => renderAsset(k, publishedSnap(), V4_THEME, CTX))],
  ['creative: QR matrix', () => qrMatrix('https://coachplus.in/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e')],
  ['creative: QR PNG (scale 8)', () => qrPng('https://coachplus.in/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e', 'branded', V4_THEME, 8)],
  // W3.6 (lane L9): brochure PDF (2 pages, 12 themes, QR drawn as rectangles) and the welcome kit PDF.
  ['creative: brochure PDF (2 pages)', () => brochurePdf(publishedSnap({ roadmapThemes: Array.from({ length: 12 }, (_, i) => `Theme ${i + 1}`) }), V4_THEME, CTX)],
  ['creative: welcome kit PDF', () => welcomeKitPdf(publishedSnap({ bring: 'A sketchbook', howClassesRun: ['Warm-up', 'Practice'] }), V4_THEME, CTX)],
  // W3.7 (lane L10): every share message (7 formats × 2 languages) guarded against 400 learner names.
  ['share messages (7 formats × 2 languages, 400 learners)', () => SHARE_FORMATS.flatMap(f => (['en', 'hi'] as const).map(l => shareText(
    { published: true, url: 'https://coachplus.in/c/perf', coachName: 'Ananya Rao', subject: 'Drawing' }, f, l, Array.from({ length: 400 }, (_, i) => `Learner${i}`))))],
  // L6 (W4, engines 2): scheduling previews and insights from real data.
  ['replacement slots (4.07)', () => replacementSlots(schedule, sessions[40].id)],
  ['schedule preview (4.10)', () => previewChange({ ...schedule, holidays }, { kind: 'add_day', batchId: 'b1', weekday: 2 })],
  ['milestones (5.07, 15.09)', () => milestones({ sessions: sessions.map(s => ({ ...s, status: 'completed' as const })), parentConnections: [], now: new Date('2027-02-01T00:00:00Z') })],
  ['data insights (5.08)', () => dataInsights({ now: NOW, attendance: sessions.map(s => ({ date: s.starts_at.slice(0, 10), present: 18, marked: 20 })), enrolments: [], fees: [] })],
  ['time-saving estimate (5.09)', () => timeSavedEstimate({ minutesPerClass: 10, weeklyClasses: coachingGlance(schedule).weeklySessions })],
  // L12 (W4 UI): view models of the two new screens (each composes the engines above once per render).
  ['overview screen model (5.07, 5.08, 5.09, 15.09)', () => overviewModel({ ...schedule, parentConnections: [{ connected_at: '2026-11-01T00:00:00Z' }], minutesPerClass: 10,
    attendance: sessions.map(s => ({ date: s.starts_at.slice(0, 10), present: 18, marked: 20 })), enrolments: [], fees: [] })],
  ['schedule change screen model (4.07, 4.10)', () => scheduleChangeModel({ ...schedule, holidays, sessionId: sessions[40].id }, { toWeekday: 2, toTime: '17:00' })],
  // v4plus/w3-creative-3 (lane L9): the coach photo (D-V4P-13): strip, then card + picture + poster + brochure with the photo.
  ['creative: coach photo on card, DP, poster and brochure', () => { const p = preparePhoto(jpegWithExif()); const photo = p.ok ? { ...p.photo, noChildren: true } : null;
    return [...(['card', 'dp', 'poster'] as const).map(k => renderAsset(k, publishedSnap({ photo }), V4_THEME, CTX)), brochurePdf(publishedSnap({ photo }), V4_THEME, CTX)]; }],
];

describe(`V4+ engine performance budget (< ${ENGINE_BUDGET_MS} ms, asserted < ${LIMIT} ms with CI margin ×${CI_MARGIN})`, () => {
  it('the fixture is the worst case named in section 17: 20 batches, 28 days', () => {
    expect(batches).toHaveLength(20);
    expect(sessions.length).toBeGreaterThanOrEqual(20 * 12 - 20);
  });
  it.each(cases)('%s', (name, fn) => {
    const ms = median(fn);
    console.log(`perf-budget ${name}: ${ms.toFixed(2)} ms (budget ${ENGINE_BUDGET_MS}, limit ${LIMIT})`);
    expect(ms).toBeLessThan(LIMIT);
  });
});
