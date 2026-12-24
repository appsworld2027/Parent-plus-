// V6-R-31, V6-R-44, V6-ACT-53 to 55: what the parent page says and what an enquiry may carry. Fictional data only.
import { describe, expect, it } from 'vitest';
import { createLibrary } from '../src/library';
import { matchIntent } from '../src/faq';
import { answerFor, assemble, classNames, draftPage, pageDays, place, readExtra } from '../src/v6/parent/page';
import { checkEnquiry, sendEnquiry, type Enquiry } from '../src/v6/parent/enquiry';
import { countNewEnquiries, loadEnquiries, withCountry } from '../src/v6/parent/enquiries';

const lib = createLibrary({ subject: 'gymnastics', subjectName: 'Gymnastics' });
const extra = { name: 'Arjun', subject: 'gymnastics', gender: 'M', look: { theme: 'theme:gymnastics.mint-arena', tone: 'tone:friendly' }, classes: [{ name: 'Beginners', day: 3, time: '16:00' }, { name: 'Beginners', day: 1, time: '16:00' }, { name: 'Advanced', day: 1, time: '18:30' }] };
const page = (over = {}, more: unknown = extra) => assemble({ ...draftPage({ activity: 'Gymnastics', about: 'x', age_group: '4 to 10', area: 'Sports hall, Koramangala', price_note: '' }, {}, 'Coach Arjun'), ...over }, readExtra(more), { ref: null, address: '', answers: null });
const ASK = lib.text('profprev.coach-will-answer');

describe('answers from the coach’s own facts', () => {
  it('times, place and age', () => {
    expect(answerFor('What are the timings?', page(), lib).text).toBe('Classes run Mon at 4 PM, 6:30 PM; Wed at 4 PM.');
    expect(answerFor('Where are the classes?', page(), lib).text).toBe('Classes are at Sports hall, Koramangala.');
    expect(answerFor('What age is it for?', page(), lib).text).toBe('This programme is planned for ages 4 to 10.');
  });
  it('a fact that is missing, a trial, safety, and anything not understood go to the coach', () => {
    const bare = page({ age_group: '', area: '' }, { ...extra, classes: [] });
    for (const q of ['What are the timings?', 'Where are the classes?', 'What age is it for?', 'What are the fees?', 'Can we try a class?', 'Is it safe?', 'Is there parking?', 'What will my child learn?', 'Do you allow parents to watch?', '???']) expect(answerFor(q, bare, lib), q).toEqual({ text: ASK, known: false });
    expect(answerFor('Is it safe?', page(), lib).known).toBe(false);
  });
  it('a day is never given another day’s time; days with the same times share a line', () => {
    const at = (...c: [number, string][]) => page({}, { ...extra, classes: c.map(([day, time]) => ({ name: 'Beginners', day, time })) });
    expect(answerFor('What are the timings?', at([1, '16:00'], [6, '10:00']), lib).text).toBe('Classes run Mon at 4 PM; Sat at 10 AM.');
    expect(answerFor('What are the timings?', at([1, '16:00'], [3, '16:00'], [5, '16:00']), lib).text).toBe('Classes run Mon, Wed, Fri at 4 PM.');
  });
  it('a question about a trial is the coach’s, even when it also asks about money', () => { for (const q of ['Is the trial free or is there a fee?', 'How much is the demo class?', 'Are trials free or is there a fee?', 'Is there a fee to try a class?', 'Do you charge for demos?']) expect(answerFor(q, page({ price_note: '₹2,000 a month' }), lib).known, q).toBe(false); });
  it('QA-DEF-13610: a fact that shares one word with the question is no answer to it', () => {
    const full = page({ price_note: '₹2,000 a month', age_group: '8 to 12' });
    for (const q of ['Is the place air conditioned?', 'Is it air conditioned?', 'Is the studio clean?', 'Is there a toilet at the centre?', 'Is there a waiting area?', 'What time do you close for holidays?', 'My daughter is of a small age, is it painful?', 'When does the next batch start?', 'Is it near the metro?', 'What are the fees for two children?', 'Do you give a fee receipt?', 'What time should we collect him?', 'Is water available?']) expect(answerFor(q, full, lib), q).toEqual({ text: ASK, known: false });
    for (const q of ['What are the timings?', 'What time does the class start?', 'When are the classes held?', 'Which days?', 'Do you have classes on Monday?', 'kab hai class?', 'What are the timmings?', 'Where is the studio?', 'Where do you teach?', 'What is the address?', 'Class kahan hai?', 'Is it near Koramangala?', 'How much are the fees?', 'What is the monthly fee?', 'fees kitni hai?', 'What age group is it for?', 'Can a 9 year old join?', 'Minimum age?']) expect(answerFor(q, full, lib).known, q).toBe(true);
  });
  it('a word that only looks like another is not guessed', () => { expect(matchIntent('Do you allow parents to watch?')).toBeNull(); expect(matchIntent('What are the timmings?')).toBe('time'); });
  it('a fact with a phone number in it is not repeated', () => { expect(answerFor('What are the fees?', page({ price_note: 'Call 9876543210' }), lib).known).toBe(false); expect(answerFor('fees?', page({ price_note: '₹2,000 a month' }), lib).text).toContain('₹2,000 a month'); });
});
describe('the page', () => {
  it('days in week order, each class once, the first part of the place', () => { expect(pageDays(page())).toEqual(['Mon', 'Wed']); expect(classNames(page())).toEqual(['Beginners', 'Advanced']); expect([place('Indiranagar, Bengaluru'), place('Navi Mumbai · Indoor'), place('')]).toEqual(['Indiranagar', 'Navi Mumbai', '']); });
  it('without the V6 answer the published timings and name are used, with no gender and the standard look', () => {
    const p = page({ timings: [{ label: 'Beginners', day: 'Fri', time: '17:00', minutes: 60, seats: null }, { label: 'Odd', day: 'Someday', time: '17:00', minutes: 60, seats: null }], pack: 'football' }, null);
    expect(p).toMatchObject({ name: 'Coach Arjun', subject: 'football', gender: '', look: {}, classes: [{ name: 'Beginners', day: 'Fri', time: '17:00' }] });
  });
  it('reads only the shape it knows', () => { expect(readExtra('x')).toBeNull(); expect(readExtra({ name: 5, gender: 'Z', look: 'x', classes: [{ name: 'A', day: 9, time: '16:00' }, { name: 'B', day: 1, time: '99:00' }, null] })).toMatchObject({ name: '', gender: '', classes: [] }); expect(readExtra(extra)!.look).toMatchObject({ theme: 'gymnastics.mint-arena', tone: 'friendly' }); });
});
describe('an enquiry', () => {
  const good: Enquiry = { parent: 'Priya', age: '6', phone: '+91 98765 43210', message: '', agree: true };
  it('needs a name, an age from 2 to 17, a phone number and the agreement; the message is optional', () => {
    expect(checkEnquiry(good)).toEqual({});
    expect(Object.keys(checkEnquiry({ parent: ' ', age: '1', phone: '12', message: 'see www.example.test', agree: false })).sort()).toEqual(['age', 'agree', 'message', 'parent', 'phone']);
  });
  it('sends nothing that fails the check, and only a plain true counts as sent', async () => {
    const calls: unknown[] = [], c = (data: unknown, error: { message: string } | null = null) => ({ rpc: async (n: string, a?: object) => { calls.push([n, a]); return { data, error }; } });
    expect(await sendEnquiry(c(true), 'ref', { ...good, agree: false })).toBe(false); expect(calls).toEqual([]);
    expect(await sendEnquiry(c(true), 'ref', good)).toBe(true); expect(calls).toEqual([['submit_page_enquiry', { p_ref: 'ref', parent_in: 'Priya', age_in: 6, phone_in: '+919876543210', message_in: '' }]]);
    expect([await sendEnquiry(c(false), 'ref', good), await sendEnquiry(c(null), 'ref', good), await sendEnquiry(c(true, { message: 'x' }), 'ref', good), await sendEnquiry(null, 'ref', good), await sendEnquiry({ rpc: async () => { throw new Error('offline'); } }, 'ref', good)]).toEqual([false, false, false, false, false]);
  });
});
describe('the coach’s enquiries', () => {
  const client = (answer: (status: string) => object) => ({ rpc: async () => ({ data: null, error: null }), from: () => { let status = ''; const q: any = { select: () => q, order: () => q, limit: () => q, eq: (_: string, v: string) => { status = v; return q; }, then: (f: any, r: any) => Promise.resolve(answer(status)).then(f, r) }; return q; } });
  const row = (id: string, status: string, at: string) => ({ id, child_name: 'Priya’s child', guardian_phone: '9876543210', note: null, status, created_at: at });
  it('new ones come first; a failure is an error, never an empty list', async () => {
    const rows = await loadEnquiries(client(s => ({ data: s === 'new' ? [row('b', 'new', '2026-12-20T00:00:00Z')] : [row('a', 'seen', '2026-12-01T00:00:00Z')], error: null }))); expect(rows.map(r => r.id)).toEqual(['b', 'a']);
    await expect(loadEnquiries(client(s => ({ data: null, error: s === 'seen' ? { message: 'x' } : null })))).rejects.toBeTruthy(); await expect(loadEnquiries(null)).rejects.toBeTruthy();
  });
  it('the count for the menu is 0 when it cannot be read', async () => { expect(await countNewEnquiries(client(() => ({ data: null, error: null, count: 3 })))).toBe(3); expect(await countNewEnquiries(client(() => ({ data: null, error: { message: 'x' } })))).toBe(0); expect(await countNewEnquiries(null)).toBe(0); });
  it('only an Indian mobile number gets the country code', () => { expect(['9876543210', '+441234567890', '0801234567'].map(withCountry)).toEqual(['+919876543210', '+441234567890', '0801234567']); });
});
