// V6.6-CHG-36, V6-SHT-45: Saved. Where every line went, up to three things new across the classes, and the two ways on; beside V6 and by itself. Fictional.
import { expect, test, type Page } from '@playwright/test';
import { SAY, SUBJECTS, button, calls, klass, line, openReview, sameSheet, sheet, v6Review } from './class-review.support';
import { KIDS, SESSIONS, at, type Data, type Subject } from './w6-support';

/** The two classes the prototype has behind it: each time one child needed practice with one skill, one activity worked, and the coach explained for too long. */
const PAST: Record<string, { child: string; skill: string; act: string }> = { drawing: { child: 'Diya', skill: 'Colour mixing', act: 'Gallery walk' }, gymnastics: { child: 'Anika', skill: 'Balance', act: 'Beam walk' } };
const past = (who: Subject, days = ['2026-12-16', '2026-12-18']) => { const p = PAST[who.id], student = `k${KIDS[who.id].indexOf(p.child)}`; return days.map((d, i) => klass({ id: `old${i}`, batch_id: 'b1', starts_at: at(d, '16:00'), ends_at: at(d, '17:00') }, {
  notes: [line({ section: 'student', student, student_name: p.child, body: `Needs more practice with ${p.skill.toLowerCase()}`, skills: [{ pack: who.id, skill: p.skill, value: 'work' }] }), line({ section: 'class', body: `${p.act} worked well`, activity_key: `own:${p.act.toLowerCase()}`, activity_name: p.act, worked: true })],
  reflections: [{ id: `f${i}`, body: 'I explained for too long', theme: 'Explaining for too long', source: 'said', quote: null, at_seconds: null, capture: null, created_at: at(d, '17:05') }] })); };
/** V6's lesson of that day tracks colour mixing; the app's own first week does not. */
const LESSON: Record<string, unknown[]> = { drawing: [{ id: 'plan1', session_id: 's0210', status: 'approved', version: 1, source_plan_id: null, plan: { pack: 'drawing', curriculumVersion: 1, templateId: 'own', objective: '', minutes: 60, materials: [], title: 'Shapes to characters', observe: ['Colour mixing', 'Fine motor'], stages: [{ kind: 'main', title: 'Shapes to characters', minutes: 60, steps: [] }] } }] };
const saved = (page: Page) => expect(sheet(page).getByText('Saved', { exact: true })).toBeVisible();
/** Talked, prepared, checked as the prototype does it (every question answered with the first child, aim reached, every idea added), and saved. */
async function talkAndSave(page: Page, who: Subject, data: Data = {}, { keep = false, words = SAY[who.id] } = {}) {
  await openReview(page, who, { ...data, tables: { session_plans: LESSON[who.id] ?? [], ...data.tables }, rpcs: { class_memory: past(who), ...data.rpcs }, functions: { 'review-words': { text: words, parts: [{ at: 0, text: words }] }, 'review-sort': { fail: 503, code: 'OFF' }, ...data.functions } });
  await button(page, 'Start recording').click(); await button(page, 'Stop and listen').click(); await button(page, 'Prepare my review').click(); await expect(sheet(page).getByText('Check your review', { exact: true })).toBeVisible();
  const asked = page.getByTestId('v6-review-ask').getByRole('button', { name: /^Diya was crying/.test(words) ? 'Diya' /* a safety line is always asked */ : 'Mira S', exact: true }); if (await asked.count()) await asked.click();
  await button(page, 'Yes').click(); const ideas = button(page, /^Add: /); while (await ideas.count()) await ideas.first().click(); if (keep) await button(page, 'Keep on phone').click();
  await button(page, /^Save \d+ notes?$/).click(); await saved(page);
}
/** The prototype's own steps of `rvdemo:kept`, with Keep on phone chosen. */
const V6_KEEP = "act('rvdemo:review',1);S.rvd.items.forEach(i=>{if(i.who){i.k=i.who[0];delete i.who;i.on=true}});S.rvd.aim='yes';ideas(S.rvd).forEach(i=>S.rvd.idst[i.key]={on:true});S.rvd.keep=true;rvSave();render()";
for (const who of [SUBJECTS[0], SUBJECTS[2]]) {
  test(`V6-SHT-45, saved, ${who.id}`, async ({ page, browser }, info) => { await talkAndSave(page, who); await sameSheet(page, await v6Review(browser, who, "act('rvdemo:kept',1)"), info, `45-${who.id}`); });
  test(`V6-SHT-45, saved, the recording stays on the phone, ${who.id}`, async ({ page, browser }, info) => { await talkAndSave(page, who, {}, { keep: true }); await sameSheet(page, await v6Review(browser, who, V6_KEEP), info, `45-keep-${who.id}`); });
}
test('nothing new across the classes: no such box, the rest as V6', async ({ page, browser }, info) => { await talkAndSave(page, SUBJECTS[0], { rpcs: { class_memory: [] } }); await expect(sheet(page).getByText('New across your classes')).toHaveCount(0); await sameSheet(page, await v6Review(browser, SUBJECTS[0], "act('rvdemo:kept',1)", { edit: () => document.querySelector('#p1 .news')!.remove() }), info, '45-no-news'); });

/** Beginners meet again on Wednesday; Intermediate comes first, on Tuesday. */
const WEEK = [...SESSIONS.filter(s => s.batch_id === 'b1'), { id: 'tue', batch_id: 'b2', starts_at: at('2026-12-22', '16:00'), ends_at: at('2026-12-22', '17:00'), status: 'scheduled' }];
for (const [name, row, route, there] of [['the class', /Class history/, 'chist', 'Class history'], ['the child', /^D ?Diya/, 'student', 'Diya'], ['my teaching', /My teaching/, 'teach', 'My teaching'], ['the next date of this class, not of another', /Next class plan/, 'plan', 'Wed, 4 – 5 PM']] as const)
  test(`a line leads to ${name}`, async ({ page }) => { await talkAndSave(page, SUBJECTS[0], { tables: { class_sessions: WEEK, feedback_facts: [] } }); await sheet(page).getByRole('button', { name: row }).click(); await expect(sheet(page)).toHaveCount(0); await expect(page.getByTestId(`v6-${route}`)).toContainText(there); });
test('Write to a parent: the message of the first child of this class is chosen, with the class of this review', async ({ page }) => {
  await talkAndSave(page, SUBJECTS[0]); await button(page, 'Write to a parent').click(); await expect(sheet(page)).toHaveCount(0); const form = page.getByTestId('v6-feedback'); await expect(form.getByRole('button', { name: 'Aarav', exact: true })).toHaveAttribute('aria-pressed', 'true'); await expect(form).toContainText('Beginners');
});
test('Done: back on Home, and nothing was written to a parent', async ({ page }) => { await talkAndSave(page, SUBJECTS[0]); await button(page, 'Done').click(); await expect(sheet(page)).toHaveCount(0); await expect(page.getByTestId('v6-today')).toBeVisible(); expect((await calls(page)).map(([n]) => n).filter(n => /^(POST|PATCH|save|send|approve|share|publish|request)/i.test(n))).toEqual(['save_class_review']); });
// V6 has no safety words (master 4.4, corrected 28 Dec): such a line stays with the coach and is never offered for a parent.
test('a line with a safety word: no message to a parent is offered for that child', async ({ page }) => {
  await talkAndSave(page, SUBJECTS[0], {}, { words: 'Diya was crying after the break.' }); await expect(sheet(page).getByText('1 added to Diya’s page')).toBeVisible(); await expect(button(page, 'Write to a parent')).toHaveCount(0);
});
test('the first child with a line that may be told, not the one with the safety word', async ({ page }) => { await talkAndSave(page, SUBJECTS[0], {}, { words: 'Diya was crying after the break. Aarav enjoyed the crayons.' }); await button(page, 'Write to a parent').click(); await expect(page.getByTestId('v6-feedback').getByRole('button', { name: 'Aarav', exact: true })).toHaveAttribute('aria-pressed', 'true'); });
test('a moment kept during the class counts with the others, although it is not sent again', async ({ page }) => {
  const now = klass({ id: 's0210', batch_id: 'b1', starts_at: at('2026-12-21', '16:00'), ends_at: at('2026-12-21', '17:00') }, { reviewed: false, notes: [line({ section: 'student', student: 'k0', student_name: 'Aarav', body: 'Drew a dragon alone', capture: 'c1' }), line({ section: 'class', body: 'Everybody shared the paint', capture: 'c2' })] });
  await talkAndSave(page, SUBJECTS[0], { rpcs: { class_memory: [now] } }, { words: 'Aarav enjoyed the crayons.' }); await expect(sheet(page).getByText('2 added to Aarav’s page')).toBeVisible(); await expect(sheet(page).getByText('1 note · aim reached')).toBeVisible();
  const [, body] = (await calls(page)).find(([n]) => n === 'save_class_review')!; expect(body.p_lines.map((l: { body: string }) => l.body)).toEqual(['Enjoyed the crayons']);
});
