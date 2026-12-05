// V6 lane L6: S-03 quick start once, S-04 unreadable register photo, S-07 unapproved profile, S-08 Class Page text screening.
// Expectations come from testing/v4/scenarios/*.md. A real product gap is an it.fails with its owner named (turns red when fixed, per testing/v4/README.md).
import { describe, expect, it } from 'vitest';
import { blocked } from '../../helpers';
import { parseChildNames, runQuickStart, nextPlan, validateQuickStart, shouldOfferQuickStart, MAX_QUICK_CHILDREN, type Deps } from '../../../../src/quickstart/plan';
import { parseScan, validateReview, namesFromLines, importPayload, type ReviewStudent } from '../../../../src/onboarding/model';
import { validatePage, publishBlockers, publicView, emptyValues, type PageValues } from '../../../../src/coachpage/page';

const recorder = () => { const log: string[] = []; const d: Deps = { saveBatch: async (id, n) => { log.push(`batch:${id}:${n}`); }, saveChild: async (id, n) => { log.push(`child:${id}:${n}`); }, saveClass: async (id) => { log.push(`class:${id}`); } }; return { log, d }; };
describe('S-03 quick start creates one batch, children and today\'s class once', () => {
  const ids = () => { let n = 0; return () => `id${++n}`; };
  it('S-03 class "Pinch pots" with Ria, Aarav, Kiara: one batch, three children, one class', async () => {
    const { log, d } = recorder(); const names = parseChildNames('Ria\nAarav\nKiara').names; const plan = nextPlan(null, { batchName: 'Pinch pots', startTime: '16:30', names }, ids());
    expect((await runQuickStart(plan, d)).failed).toBeNull(); expect(log.filter(l => l.startsWith('batch'))).toHaveLength(1); expect(log.filter(l => l.startsWith('child'))).toHaveLength(3); expect(log.filter(l => l.startsWith('class'))).toHaveLength(1);
  });
  it('S-03 tapping twice (same plan and done set) creates nothing new; a retry after a lost response keeps one batch', async () => {
    const { log, d } = recorder(); const plan = nextPlan(null, { batchName: 'Pinch pots', startTime: '16:30', names: ['Ria', 'Aarav', 'Kiara'] }, ids());
    const first = await runQuickStart(plan, d); const again = await runQuickStart(plan, d, first.done); expect(again.failed).toBeNull(); expect(log).toHaveLength(5);
    const second = nextPlan(plan, { batchName: 'Pinch pots', startTime: '16:30', names: ['Ria', 'Aarav', 'Kiara'] }, ids()); expect(second.batchId).toBe(plan.batchId); expect(second.childIds).toEqual(plan.childIds);
  });
  it('S-03 a failure part-way retries only what is missing', async () => {
    const calls: string[] = []; let fail = true; const d: Deps = { saveBatch: async () => { calls.push('b'); }, saveChild: async (_i, n) => { calls.push(n); if (n === 'Aarav' && fail) throw new Error('x'); }, saveClass: async () => { calls.push('c'); } };
    const plan = nextPlan(null, { batchName: 'Pinch pots', startTime: '16:30', names: ['Ria', 'Aarav', 'Kiara'] }, ids()); const r1 = await runQuickStart(plan, d); expect(r1.failed).toBe('child:1');
    fail = false; await runQuickStart(plan, d, r1.done); expect(calls.filter(c => c === 'b')).toHaveLength(1); expect(calls.filter(c => c === 'Ria')).toHaveLength(1);
  });
  it('S-03 boundaries: blank class name, 0 names, too many names are refused with a reason; Hindi names are kept', () => {
    expect(validateQuickStart({ batchName: ' ', startTime: '16:30', childText: 'Ria' })).toMatch(/class name/); expect(validateQuickStart({ batchName: 'Pinch pots', startTime: '16:30', childText: '' })).toMatch(/at least one child/);
    expect(parseChildNames(Array.from({ length: 51 }, (_, i) => `Kid${i}`).join('\n')).error).toMatch(/up to/); expect(parseChildNames(Array.from({ length: MAX_QUICK_CHILDREN }, (_, i) => `Kid${i}`).join('\n')).error).toBeNull();
    expect(parseChildNames('रिया\nआरव').names).toEqual(['रिया', 'आरव']);
  });
  it('S-03 quick start is offered only to a coach with no children and no class; never while loading or after an error', () => {
    expect(shouldOfferQuickStart({ loading: false, error: false, students: 0, batches: 0 })).toBe(true);
    for (const s of [{ loading: true, error: false, students: 0, batches: 0 }, { loading: false, error: true, students: 0, batches: 0 }, { loading: false, error: false, students: 1, batches: 0 }, { loading: false, error: false, students: 0, batches: 1 }]) expect(shouldOfferQuickStart(s)).toBe(false);
  });
  // GAP: the spec says two children with the same first name are both created with a warning and never merged; the code silently keeps one.
  // Owner: src/quickstart is a shell-lane file (P31); reported to the orchestrator. Turns red when fixed: then make this a plain test.
  blocked('P31', 'S-03 duplicate first names are both kept (warn, no merge)', () => { expect(parseChildNames('Aarav\nAarav').names).toEqual(['Aarav', 'Aarav']); });
});

describe('S-04 unreadable register photo: nothing guessed, blank age stays blank', () => {
  it('S-04 an unreadable photo gives no students and keeps the typed-names path; nothing is invented', () => {
    expect(parseScan({ students: [], warnings: ['Photo unreadable'] })).toMatchObject({ students: [], warnings: ['Photo unreadable'] });
    expect(namesFromLines(['Ria', 'Aarav']).map(s => s.name)).toEqual(['Ria', 'Aarav']);
  });
  it('S-04 a blank age stays blank, never 0; an unsupported age is blanked', () => {
    const s = parseScan({ students: [{ name: 'Ria', age: null }, { name: 'Aarav', age: '' }, { name: 'Kiara', age: 'seven' }] }).students; for (const x of s) expect(x.age).toBe('');
    const row: ReviewStudent = { key: 'k', id: 'n', name: 'Ria', age: '', guardian: '', email: '', phone: '', proficiency: 'unassessed', warnings: [], mode: 'new', selected: true };
    expect(importPayload([row])[0]).toMatchObject({ age: null });
  });
  it('S-04 rows are saved only after review: nothing selected, or an empty name, is refused', () => {
    const roster = { students: [], batches: [], contacts: [], enrolments: [] } as never; const row: ReviewStudent = { key: 'k', id: 'n', name: 'Ria', age: '', guardian: '', email: '', phone: '', proficiency: 'unassessed', warnings: [], mode: 'new', selected: false };
    expect(validateReview([row], roster)).toBeTruthy(); expect(validateReview([{ ...row, selected: true, name: ' ' }], roster)).toBeTruthy(); expect(validateReview([{ ...row, selected: true }], roster)).toBeNull();
  });
  it('S-04 more than 50 scanned rows are refused outright', () => { expect(() => parseScan({ students: Array(51).fill({ name: 'x' }) })).toThrow(); });
});

const good: PageValues = { ...emptyValues(), activity: 'Pinch pots', about: 'Pinch pots, ages 4 to 7', age_group: 'ages 4 to 7', area: 'Indiranagar' };
describe('S-07 unapproved profile: Class Page preview only', () => {
  it('S-07 Draft, Pending (Submitted) and Rejected profiles cannot publish; only Verified can', () => {
    for (const p of ['draft', 'pending', 'rejected'] as const) expect(publishBlockers(p, good, [], true), p).toContain('Get verified first');
    expect(publishBlockers('verified', good, [], true)).toEqual([]);
  });
  it('S-07 verified but unsaved or incomplete still blocks sharing, with the reason', () => { expect(publishBlockers('verified', good, [], false)).toEqual(['save your changes']); expect(publishBlockers('verified', emptyValues(), [], true)).toContain('complete the page'); });
  it('S-07 a link that is switched off shows nothing publicly, and a shared page exposes only the whitelisted fields', () => {
    expect(publicView({ status: 'off', token: 't', values: good })).toBeNull(); expect(publicView({ status: 'shared', token: null, values: good })).toBeNull();
    const v = publicView({ status: 'shared', token: 't', values: good, owner_name: 'Meera', extra: 'secret', phone: '9' } as never)!; expect(Object.keys(v).sort()).toEqual(['about', 'activity', 'age_group', 'area', 'coach_name', 'price_note']);
  });
});

describe('S-08 Class Page text screening', () => {
  const F = 'Friendly pottery classes for kids. '; // the About field needs 20 to 600 characters
  const err = (about: string, kids: string[] = []) => validatePage({ ...good, about: F + about }, kids).about;
  it('S-08 flat number, 10-digit phone and child name are each refused with their own reason; clean text saves', () => {
    expect(err('Flat 4B Rose Apts')).toMatch(/address, phone number or email/);
    expect(err('98765 43210')).toMatch(/address, phone number or email/);
    expect(err('Ria is our best', ['Ria'])).toBe('Do not name children on this page.');
    expect(err('Pinch pots, ages 4 to 7')).toBeUndefined();
    expect(validatePage({ ...good, about: 'Pots' }, []).about).toMatch(/20 to 600/); // short text is refused for length, not hidden
  });
  it('S-08 phone variants: spaces, dashes, +91 and brackets are refused; 9 and 11 digits are judged honestly', () => {
    for (const t of ['98765-43210', '+91 98765 43210', '(98765) 43210', '9 8 7 6 5 4 3 2 1 0', '९८७६५४३२१०']) expect(err(t), t).toMatch(/phone/);
    expect(err('Call 987654321')).toMatch(/phone/); expect(err('Call 98765432109')).toMatch(/phone/); // 9 and 11 digits are refused too: the rule is deliberately stricter (7+ digits)
    expect(err('Open 5 days, ages 4 to 7, 12 seats')).toBeUndefined(); // ordinary numbers still pass
  });
  it('S-08 empty and over-long text, Hindi text and markup', () => {
    expect(validatePage({ ...good, activity: '' }, []).activity).toBeTruthy(); expect(err('x'.repeat(601))).toBeTruthy(); expect(err('मिट्टी के बर्तन, उम्र 4 से 7')).toBeUndefined(); // markup like <b> is NOT RUN here: the page renders as plain text; browser leg pending
  });
  it('S-08 web links, emails and social handles are refused; a child name inside another word is not a false alarm', () => {
    for (const t of ['see www.example.com', 'me@example.com', 'wa.me/919876543210']) expect(err(t), t).toBeTruthy();
    expect(err('Aarav is lovely', ['Aarav Shah'])).toBe('Do not name children on this page.'); expect(err('Arias class', ['Ria'])).toBeUndefined();
  });
});
