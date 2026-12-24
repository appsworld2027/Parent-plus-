// @vitest-environment happy-dom
// The safety card, Families and Enrolments in the V6 look (V6-XSC-26, 28, 66): the earlier rules, words and requests, through the V6 views. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Roster } from '../../src/roster/model';
const auth = vi.hoisted(() => ({ academy: { id: 'a1', name: 'Fictional Studio', role: 'owner', timezone: 'Asia/Kolkata' } as { id: string; name: string; role: string; timezone: string } | null }));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'new-uuid' }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ ...auth, session: { user: { id: 'u1' } } }) }));
const card = vi.hoisted(() => ({ loadSafetyCard: vi.fn(), saveSafetyCard: vi.fn() }));
vi.mock('../../src/safety/service', () => card);
const fam = vi.hoisted(() => ({ loadFamilies: vi.fn(), loadBatchMembership: vi.fn(), loadDeliveredUpdates: vi.fn(), disconnectFamily: vi.fn(), notifyConnected: vi.fn(), familiesFailure: () => 'The Families list could not be loaded. Please try again.' }));
vi.mock('../../src/roster/familiesService', () => fam);
const svc = vi.hoisted(() => ({ loadRoster: vi.fn(), endEnrolment: vi.fn(), addBatchStudents: vi.fn(), pauseEnrolment: vi.fn(), resumeEnrolment: vi.fn(), rosterFailure: (_e: unknown, m: string) => `${m} Reference: PP-TEST` }));
vi.mock('../../src/roster/service', () => svc);
vi.mock('../../src/v6/extra/FeeRecords', () => ({ FeeRecords: () => null })); // the other screen the index opens, tested on its own
import { Enrolment, Families, SafetyNote, can } from '../../src/v6/more';
import { ShellContext, type Shell } from '../../src/v6/shell/context';
import { FeedbackProvider, useFeedback } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root, noticed: string[]; const shell = { go: vi.fn(), tab: vi.fn(), back: vi.fn(), toast: vi.fn(), hold: vi.fn() }, back = vi.fn();
const settle = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const all = (name: string) => [...host.querySelectorAll('[role=button],button')].filter(e => (e.getAttribute('aria-label') ?? e.textContent) === name) as HTMLElement[];
const btn = (name: string) => all(name)[0], off = (name: string) => btn(name).getAttribute('aria-disabled') === 'true';
const tap = async (name: string) => { expect(btn(name), name).toBeTruthy(); await act(async () => { btn(name).click(); }); await settle(); };
const field = (label: string) => host.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement;
const type = async (label: string, value: string) => { expect(field(label), label).toBeTruthy(); await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field(label), value); field(label).dispatchEvent(new Event('input', { bubbles: true })); }); };
const text = () => host.textContent ?? '', alerts = () => [...host.querySelectorAll('[role=alert]')].map(e => e.textContent);
function Spy() { const { notice } = useFeedback(); if (notice) noticed.push(notice.message); return null; }
const mount = async (node: React.ReactNode) => { await act(async () => { root.render(<FeedbackProvider><Spy /><ShellContext.Provider value={{ route: null, params: {}, waiting: false, ...shell } as unknown as Shell}>{node}</ShellContext.Provider></FeedbackProvider>); }); await settle(); };
const refused = (code: string, message = '') => Object.assign(new Error(message), { code });
const later = <T,>() => { let done!: (v: T) => void; return { promise: new Promise<T>(r => { done = r; }), done: (v: T) => done(v) }; };
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T06:00:00Z') }); vi.resetAllMocks(); noticed = []; localStorage.clear(); sessionStorage.clear();
  auth.academy = { id: 'a1', name: 'Fictional Studio', role: 'owner', timezone: 'Asia/Kolkata' };
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); vi.useRealTimers(); });

const as = (role: unknown) => { auth.academy = { id: 'a1', name: 'Fictional Studio', role: role as string, timezone: 'Asia/Kolkata' }; };
describe('who may open what, as the database answers', () => {
  // role: safety card, families, enrolments, invite or disconnect, what a parent sees
  for (const [role, ...may] of [['owner', true, true, true, true, true], ['admin', false, true, false, false, false], ['coach', false, true, false, false, true], ['assistant', false, false, false, false, false], ['', false, false, false, false, false], [undefined, false, false, false, false, false]] as const)
    it(`${role || 'unknown'}`, () => { const a = { role }; expect([can.safetyNote(a), can.families(a), can.enrolment(a), can.connectFamily(a), can.parentPreview(a)]).toEqual(may); });
  it('no academy opens nothing', () => { for (const rule of Object.values(can)) for (const none of [null, undefined]) expect(rule(none)).toBe(false); });
  for (const role of ['admin', 'coach', 'something else']) it(`${role}: the safety card and the enrolments ask the server for nothing`, async () => {
    as(role); await mount(<SafetyNote student="s1" name="Fictional Ria" onBack={back} />); expect(alerts()).toEqual(['The safety card could not load. Do not assume there is none: try again later.']); expect(host.querySelector('input')).toBeNull(); expect(card.loadSafetyCard).not.toHaveBeenCalled();
    await mount(<Enrolment student="s1" name="Fictional Ria" onBack={back} />); expect(alerts()).toEqual(['Only the academy can change this. Ask the owner.']); expect(svc.loadRoster).not.toHaveBeenCalled(); await tap('Back'); expect(back).toHaveBeenCalledTimes(1);
  });
});
describe('Safety card', () => {
  const show = (over = {}) => mount(<SafetyNote student="s1" name="Fictional Ria" onBack={back} {...over} />);
  it('typed words are asked about before Back, a tab or anything else loses them (QA-DEF-13527); saved, put back or never typed, nothing is asked', async () => {
    const leave = vi.fn(), held = () => shell.hold.mock.lastCall?.[0]; Object.assign(shell, { leave });
    try {
      card.loadSafetyCard.mockResolvedValue({ contact: 'Fictional Aunt 000', pickup: 'Grandmother' }); card.saveSafetyCard.mockResolvedValue(undefined); await show(); expect(held()).toBe(false);
      await type('Emergency contact', 'Fictional Uncle 111'); expect(held()).toBe(true); await tap('Back'); expect(leave).toHaveBeenCalledTimes(1); expect(back).not.toHaveBeenCalled(); leave.mock.calls[0][0](); expect(back).toHaveBeenCalledTimes(1);
      await type('Emergency contact', 'Fictional Aunt 000'); expect(held()).toBe(false); await type('Emergency contact', 'Fictional Uncle 111'); await tap('Save safety card'); expect(held()).toBe(false);
      await type('Who may pick up', 'Neighbour'); await tap('👥Students'); expect(shell.tab).not.toHaveBeenCalled(); expect(leave).toHaveBeenCalledTimes(2);
    } finally { Object.assign(shell, { leave: undefined }); }
  });
  it('shows the saved card with the earlier words; Back is the caller’s', async () => {
    card.loadSafetyCard.mockResolvedValue({ contact: 'Fictional Aunt 000', pickup: 'Grandmother' }); await show();
    expect(card.loadSafetyCard).toHaveBeenCalledWith('s1'); expect(field('Emergency contact').value).toBe('Fictional Aunt 000'); expect(field('Who may pick up').value).toBe('Grandmother');
    for (const words of ['Safety card', 'Fictional Ria', 'Private to you. Use only what the parent shares.', 'Card saved.']) expect(text()).toContain(words);
    expect(field('Emergency contact').placeholder).toBe('Name and phone'); expect(field('Who may pick up').placeholder).toBe('e.g. Mother or grandmother');
    await tap('Back'); expect(back).toHaveBeenCalledTimes(1);
  });
  it('fails closed: a card that did not load is never shown as empty, and cannot be written over', async () => {
    card.loadSafetyCard.mockRejectedValue(refused('42501')); await show();
    expect(alerts()).toContain('The safety card could not load. Do not assume there is none: try again later.'); expect(off('Save safety card')).toBe(true); await tap('Save safety card'); expect(card.saveSafetyCard).not.toHaveBeenCalled();
  });
  it('checks before it saves, saves once, and a refusal keeps the text', async () => {
    card.loadSafetyCard.mockResolvedValue(null); await show(); expect(text()).not.toContain('Card saved.');
    await tap('Save safety card'); expect(alerts()).toContain('Add an emergency contact.'); expect(card.saveSafetyCard).not.toHaveBeenCalled();
    await type('Emergency contact', ' Fictional Aunt 000 '); expect(alerts()).toEqual([]);
    card.saveSafetyCard.mockRejectedValueOnce(refused('42501')); await tap('Save safety card'); expect(alerts()).toContain('You cannot change this card. Check you are signed in to the right academy.');
    card.saveSafetyCard.mockRejectedValueOnce(new Error('offline')); await tap('Save safety card'); expect(alerts()).toContain('The safety card could not be saved. Your text is kept; try again.'); expect(field('Emergency contact').value).toBe(' Fictional Aunt 000 ');
    const wait = later<void>(); card.saveSafetyCard.mockReturnValueOnce(wait.promise); await act(async () => { btn('Save safety card').click(); }); expect(off('Save safety card')).toBe(true); await tap('Save safety card'); await act(async () => { wait.done(); }); await settle();
    expect(card.saveSafetyCard).toHaveBeenCalledTimes(3); expect(card.saveSafetyCard).toHaveBeenLastCalledWith('s1', { contact: 'Fictional Aunt 000', pickup: '' }, null); expect(text()).toContain('Safety card saved. Only you can see it.');
  });
  it('nothing of it reaches a toast, a notice or the device', async () => {
    card.loadSafetyCard.mockResolvedValue({ contact: 'Fictional Aunt 000', pickup: 'Grandmother' }); await show(); await type('Who may pick up', 'Fictional Uncle'); await tap('Save safety card');
    expect(noticed).toEqual([]); expect(shell.toast).not.toHaveBeenCalled(); expect(localStorage.length + sessionStorage.length).toBe(0); expect(location.href).not.toMatch(/Aunt|Uncle|Ria/);
  });
  it('read only: shown, not changed, no Save', async () => {
    card.loadSafetyCard.mockResolvedValue({ contact: 'Fictional Aunt 000', pickup: '' }); await show({ readOnly: true }); expect(field('Emergency contact').readOnly).toBe(true); expect(btn('Save safety card')).toBeUndefined();
  });
  it('another child never sees the first child’s card', async () => {
    card.loadSafetyCard.mockResolvedValueOnce({ contact: 'Fictional Aunt 000', pickup: 'Grandmother' }).mockResolvedValueOnce(null); await show(); await show({ student: 's2', name: 'Fictional Tara' });
    expect(field('Emergency contact').value).toBe(''); expect(text()).not.toContain('Card saved.');
  });
});

describe('Families', () => {
  const row = (id: string, name: string, status: string, over = {}) => ({ student_id: id, student_name: name, status, link_id: status === 'connected' ? `l-${id}` : null, request_id: null, held_count: 0, oldest_held_expires_at: null, ...over });
  const ROWS = [row('s1', 'Fictional Ria', 'connected'), row('s2', 'Fictional Tara', 'not_invited', { held_count: 2, oldest_held_expires_at: '2026-12-30T06:00:00Z' }), row('s3', 'Fictional Meena', 'requested'), row('s4', 'Fictional Old', 'left')];
  const show = async (rows: unknown = ROWS) => { if (rows) fam.loadFamilies.mockResolvedValue(rows); fam.loadBatchMembership.mockResolvedValue({ batches: [{ id: 'b1', name: 'Clay Club' }], enrolments: [{ student_id: 's1', batch_id: 'b1' }, { student_id: 's2', batch_id: 'b1' }] }); fam.loadDeliveredUpdates.mockResolvedValue([{ id: 'u1', kind: 'feedback', date: '2026-12-20', text: 'Fictional: made a bowl.' }]); await mount(<Families onBack={back} />); };
  it('counts the families, names each batch, and lists who is not connected first', async () => {
    await show(); for (const words of ['Families connected', 'Updates are only visible inside Parent Plus.', '1/3', '1 of 3 families connected', '2 updates held for 1 family.', 'Clay Club', '1 of 2 connected', '50%', 'Not connected yet', 'Not invited · 2 held', '2 updates are held until this family connects', 'Pending approval', 'Invite ›', 'Open ›']) expect(text()).toContain(words);
    expect(text()).not.toContain('Fictional Old'); expect(host.querySelector('[aria-label="Clay Club: 1 of 2 connected"]')).not.toBeNull(); expect(host.querySelector('[data-testid="families-ring-arc"]')).not.toBeNull();
    await tap('Back'); expect(back).toHaveBeenCalledTimes(1);
  });
  it('a family to invite opens that student in V6, after it was read afresh', async () => {
    await show(); await tap('Invite Fictional Tara\'s family'); expect(fam.loadFamilies).toHaveBeenCalledTimes(2); expect(shell.go).toHaveBeenCalledWith('student', { student: 's2' });
  });
  it('a child that left meanwhile is said so, and nothing opens', async () => { await show(); fam.loadFamilies.mockResolvedValue([ROWS[0]]); await tap('Invite Fictional Tara\'s family'); expect(alerts()).toContain('That child is no longer on your list.'); expect(shell.go).not.toHaveBeenCalled(); });
  it('an answer that comes after the coach left opens nothing', async () => {
    await show(); const wait = later<unknown>(); fam.loadFamilies.mockReturnValue(wait.promise); await tap('Invite Fictional Tara\'s family'); await mount(<></>); await act(async () => { wait.done(ROWS); }); await settle(); expect(shell.go).not.toHaveBeenCalled();
  });
  it('a connected family: what the parent sees, and disconnecting takes a second yes', async () => {
    await show(); await tap('Open Fictional Ria\'s family'); expect(fam.loadDeliveredUpdates).toHaveBeenCalledWith('a1', 's1');
    for (const words of ['New update from your coach', 'Fictional Ria · Clay Club', 'Sun, 20 Dec 2026', 'Fictional: made a bowl.', 'Only Fictional Ria’s information is shown. Nothing about other families.']) expect(text()).toContain(words);
    await tap('Disconnect parent'); expect(fam.disconnectFamily).not.toHaveBeenCalled(); expect(alerts()).toContain('Parent access ends at once. Held updates are not delivered.'); await tap('Keep connected'); expect(btn('Disconnect parent')).toBeTruthy();
    await tap('Disconnect parent'); fam.disconnectFamily.mockRejectedValueOnce(new Error('offline')); await tap('Disconnect now'); expect(alerts()).toContain('The Parent could not be disconnected. Check your connection and try again.');
    fam.disconnectFamily.mockResolvedValue(undefined); fam.loadFamilies.mockResolvedValue([row('s1', 'Fictional Ria', 'not_invited')]); await tap('Disconnect now'); expect(fam.disconnectFamily).toHaveBeenLastCalledWith('l-s1'); expect(text()).toContain('0 of 1 families connected');
  });
  it('an Admin sees who is connected, and no button the server would refuse', async () => { as('admin'); await show(); expect(text()).toContain('1 of 3 families connected'); expect(text()).not.toMatch(/Invite ›|Open ›/); expect(btn('Open Fictional Ria\'s family')).toBeUndefined(); expect(btn('Invite Fictional Tara\'s family')).toBeUndefined(); });
  it('an invited coach sees what the parent sees, and cannot invite or disconnect', async () => { as('coach'); await show(); expect(btn('Invite Fictional Tara\'s family')).toBeUndefined(); await tap('Open Fictional Ria\'s family'); expect(text()).toContain('Fictional: made a bowl.'); expect(btn('Disconnect parent')).toBeUndefined(); });
  it('an unknown role reads nothing', async () => { as('something else'); await show(); expect(fam.loadFamilies).not.toHaveBeenCalled(); expect(alerts()).toEqual(['Only the academy can change this. Ask the owner.']); });
  it('Back from a family returns to the list, not away', async () => { await show(); await tap('Open Fictional Ria\'s family'); await tap('Back'); expect(back).not.toHaveBeenCalled(); expect(text()).toContain('Not connected yet'); });
  it('a failed list says so and can be tried again; no batches still shows the families', async () => {
    fam.loadFamilies.mockRejectedValueOnce(new Error('offline')).mockResolvedValue([row('s1', 'Fictional Ria', 'connected')]); await show(null); fam.loadBatchMembership.mockRejectedValue(new Error('offline'));
    expect(alerts()).toContain('The Families list could not be loaded. Please try again.'); await tap('Try again'); expect(text()).toContain('Everyone is connected.');
  });
});

describe('Enrolments', () => {
  const roster = (over: Partial<Roster> = {}): Roster => ({
    students: [{ id: 's1', name: 'Fictional Ria', age_years: 4, archived_at: null }], contacts: [], pauses: [],
    batches: ['Clay Club', 'Pottery Club', 'Paper Club', 'Old Club'].map((name, i) => ({ id: `b${i + 1}`, name, room: '', monthly_fee_paise: 0, archived_at: i === 3 ? '2026-11-01T00:00:00Z' : null })),
    enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }, { id: 'e3', student_id: 's1', batch_id: 'b3', starts_on: '2026-08-01', ends_on: '2026-09-01' }, { id: 'e4', student_id: 's1', batch_id: 'b4', starts_on: '2026-08-01', ends_on: null }], ...over });
  const show = async (r: Partial<Roster> = {}) => { svc.loadRoster.mockResolvedValue(roster(r)); await mount(<Enrolment student="s1" name="Fictional Ria" onBack={back} />); };
  const FROM = 'First paused day in Clay Club (YYYY-MM-DD, blank = today)', UNTIL = 'Last paused day in Clay Club (YYYY-MM-DD, blank = until I resume)', LAST = 'Last class date in Clay Club (YYYY-MM-DD)';
  const ends = (ends_on: string | null) => ({ enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on }] });
  it('shows the batches of today; an archived one is read only, one already left is not there', async () => {
    await show(); for (const words of ['Enrolments', 'Clay Club', 'Active', 'From Thu, 1 Oct 2026', 'Old Club', 'Archived', 'From Sat, 1 Aug 2026 · read only']) expect(text()).toContain(words);
    expect(text()).not.toContain('Paper Club'); for (const what of ['Pause', 'Leave', 'Transfer']) { expect(btn(`${what} Clay Club`)).toBeTruthy(); expect(btn(`${what} Old Club`)).toBeUndefined(); }
    expect(off('See your class Old Club')).toBe(true); await tap('See your class Clay Club'); expect(shell.go).toHaveBeenCalledWith('classes');
  });
  it('pause: the date rules stop it before anything is sent; blank dates mean today until resumed', async () => {
    await show(); await tap('Pause Clay Club'); expect(text()).toContain('Fictional Ria stays enrolled. Paused days are left off the attendance list, class messages wait until Fictional Ria is back, and a month paused on every day gets no new invoice. Resume any time.');
    await type(FROM, '2026-12-01'); await tap('Confirm pause in Clay Club'); expect(alerts()).toContain('A pause cannot start in the past. Choose today or a later day.'); expect(svc.pauseEnrolment).not.toHaveBeenCalled();
    await tap('Keep Fictional Ria active in Clay Club'); expect(alerts()).toEqual([]); await tap('Pause Clay Club'); expect(field(FROM).value).toBe(''); expect(field(UNTIL).value).toBe('');
    svc.pauseEnrolment.mockRejectedValueOnce(refused('22023', 'class already ended')); await tap('Confirm pause in Clay Club'); expect(alerts()[0]).toMatch(/^A class that already ended today has no attendance/);
    svc.pauseEnrolment.mockResolvedValue('p1'); svc.loadRoster.mockResolvedValue(roster({ pauses: [{ id: 'p1', enrolment_id: 'e1', paused_from: '2026-12-23', paused_until: null, cancelled_at: null }] })); await tap('Confirm pause in Clay Club');
    expect(svc.pauseEnrolment).toHaveBeenLastCalledWith('s1', 'b1', '2026-12-23', null); expect(text()).toContain('Fictional Ria is paused in Clay Club until you resume. Enrolment, fees history and past attendance are kept.'); expect(text()).toContain('Paused from Wed, 23 Dec 2026 until resumed. Not on the attendance list; no new fee invoice for a fully paused month.');
    svc.resumeEnrolment.mockRejectedValueOnce(refused('22023')); await tap('Resume Clay Club'); expect(alerts()).toContain('This child is not paused any more. Reload the profile.');
    svc.loadRoster.mockResolvedValue(roster()); svc.resumeEnrolment.mockResolvedValue(undefined); await tap('Resume Clay Club'); expect(text()).toContain('Fictional Ria is back in Clay Club. Attendance and fees count again from today.'); expect(btn('Pause Clay Club')).toBeTruthy();
  });
  it('leaving: a date is needed, a planned one stays visible and can be undone', async () => {
    await show(); await tap('Leave Clay Club'); await tap('Confirm leaving Clay Club'); expect(alerts()).toContain('Enter the last class date as YYYY-MM-DD.');
    await type(LAST, '2026-09-01'); await tap('Confirm leaving Clay Club'); expect(alerts()).toContain('The last date cannot be before the student joined this class (2026-10-01).'); expect(svc.endEnrolment).not.toHaveBeenCalled();
    await type(LAST, '2026-12-30'); svc.endEnrolment.mockRejectedValueOnce(refused('22023')); await tap('Confirm leaving Clay Club'); expect(alerts()[0]).toMatch(/^That date is not allowed/); expect(field(LAST).value).toBe('2026-12-30');
    svc.endEnrolment.mockResolvedValue(undefined); svc.loadRoster.mockResolvedValue(roster(ends('2026-12-30'))); await tap('Confirm leaving Clay Club');
    expect(svc.endEnrolment).toHaveBeenLastCalledWith('s1', 'b1', '2026-12-30'); expect(text()).toContain('Fictional Ria will leave Clay Club after Wed, 30 Dec 2026. Other classes are not affected.'); expect(text()).toContain('From Thu, 1 Oct 2026 · Leaves after Wed, 30 Dec 2026'); expect(btn('Leave Clay Club')).toBeUndefined();
    svc.loadRoster.mockResolvedValue(roster()); await tap('Undo leaving Clay Club'); expect(svc.endEnrolment).toHaveBeenLastCalledWith('s1', 'b1', null); expect(text()).toContain('Fictional Ria stays in Clay Club. The planned leave date was removed.');
  });
  it('transfer: joins the new batch first, then leaves; a class left before is offered again', async () => {
    await show(); await tap('Transfer Clay Club'); expect(btn('Transfer to Pottery Club')).toBeTruthy(); expect(btn('Transfer to Paper Club')).toBeTruthy(); expect(btn('Transfer to Old Club')).toBeUndefined(); expect(text()).not.toContain('Not offered because');
    await tap('Transfer to Pottery Club'); expect(svc.addBatchStudents).toHaveBeenCalledWith('a1', 'b2', ['s1']); expect(svc.endEnrolment).toHaveBeenCalledWith('s1', 'b1', '2026-12-23'); expect(svc.addBatchStudents.mock.invocationCallOrder[0]).toBeLessThan(svc.endEnrolment.mock.invocationCallOrder[0]);
    expect(text()).toContain('Fictional Ria moved from Clay Club to Pottery Club.');
  });
  // QA-DEF-13566: moved from Clay to Pottery today, and back the same day.
  const moved = { enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: '2026-12-23' }, { id: 'e2', student_id: 's1', batch_id: 'b2', starts_on: '2026-12-23', ends_on: null }] };
  it('back on the same day: the class the child leaves today is offered; the leaving there is undone first, then the other class ends', async () => {
    await show(moved); await tap('Transfer Pottery Club'); expect(btn('Transfer to Clay Club')).toBeTruthy(); expect(btn('Transfer to Pottery Club')).toBeUndefined(); expect(text()).not.toContain('No other class to move to');
    await tap('Transfer to Clay Club'); expect(svc.endEnrolment.mock.calls).toEqual([['s1', 'b1', null], ['s1', 'b2', '2026-12-23']]); expect(svc.addBatchStudents).not.toHaveBeenCalled(); expect(text()).toContain('Fictional Ria moved from Pottery Club to Clay Club.');
  });
  it('back on the same day, half done: not undone changes nothing, undone but not left says the child is in both', async () => {
    await show(moved); await tap('Transfer Pottery Club'); svc.endEnrolment.mockRejectedValueOnce(new Error('offline')); await tap('Transfer to Clay Club'); expect(alerts()[0]).toMatch(/^Moving Fictional Ria could not be confirmed\. Nothing was changed\./); expect(svc.endEnrolment).toHaveBeenCalledTimes(1);
    svc.endEnrolment.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('offline')); await tap('Transfer to Clay Club'); expect(alerts()[0]).toContain('is now in both Pottery Club and Clay Club');
  });
  it('undoing a leaving says which other class the child is in as well; one they are leaving too, or one that is archived, is not named', async () => {
    await show(moved); svc.loadRoster.mockResolvedValue(roster({ enrolments: moved.enrolments.map(e => ({ ...e, ends_on: null })) })); await tap('Undo leaving Clay Club'); expect(text()).toContain('Fictional Ria stays in Clay Club. The planned leave date was removed. Fictional Ria is also in Pottery Club.');
    await act(async () => { root.render(null); }); const both = { enrolments: [...moved.enrolments.map(e => ({ ...e, ends_on: '2026-12-23' })), { id: 'e4', student_id: 's1', batch_id: 'b4', starts_on: '2026-08-01', ends_on: null }] }; await show(both); await tap('Undo leaving Clay Club'); expect(text()).toContain('The planned leave date was removed.'); expect(text()).not.toContain('is also in');
  });
  it('transfer half done: says the child is in both and how to finish; not joined: nothing was changed', async () => {
    await show(); await tap('Transfer Clay Club'); svc.endEnrolment.mockRejectedValue(new Error('offline')); await tap('Transfer to Pottery Club'); expect(alerts()).toContain('Fictional Ria is now in both Clay Club and Pottery Club: joining Pottery Club worked, but leaving Clay Club could not be confirmed. Use Leave on Clay Club to finish.');
    await tap('Transfer Clay Club'); svc.addBatchStudents.mockRejectedValue(new Error('offline')); await tap('Transfer to Pottery Club'); expect(alerts()[0]).toMatch(/^Moving Fictional Ria could not be confirmed\. Nothing was changed\. Retry safely\./); expect(btn('Cancel transfer')).toBeTruthy();
  });
  it('two quick taps send one request, and nobody leaves the page while it runs', async () => {
    await show(); await tap('Leave Clay Club'); await type(LAST, '2026-12-30'); const wait = later<void>(); svc.endEnrolment.mockReturnValue(wait.promise);
    await act(async () => { btn('Confirm leaving Clay Club').click(); btn('Confirm leaving Clay Club').click(); }); await settle(); expect(svc.endEnrolment).toHaveBeenCalledTimes(1); expect(off('Confirm leaving Clay Club')).toBe(true);
    await tap('Back'); expect(back).not.toHaveBeenCalled(); expect(shell.toast).toHaveBeenCalledWith('Please wait for the save to finish.'); await act(async () => { wait.done(); }); await settle(); await tap('Back'); expect(back).toHaveBeenCalledTimes(1);
  });
  it('an archived student: the batches are shown, nothing can be changed', async () => { await show({ students: [{ id: 's1', name: 'Fictional Ria', age_years: 4, archived_at: '2026-12-01T00:00:00Z' }] }); expect(text()).toContain('Archived. Parent access is off and history is kept.'); expect(btn('Pause Clay Club')).toBeUndefined(); });
  it('no batch, an unknown child and a failed read each say so', async () => {
    await show({ enrolments: [] }); expect(text()).toContain('This student is not in a class yet.'); await mount(<Enrolment student="s9" name="Fictional Gone" onBack={back} />); expect(text()).toContain('This student is not on your list');
    svc.loadRoster.mockReset().mockRejectedValueOnce(refused('42501')).mockResolvedValue(roster()); await mount(<></>); await mount(<Enrolment student="s1" name="Fictional Ria" onBack={back} />); expect(alerts()[0]).toMatch(/^Your roster could not be loaded\. Check the connection and retry\./); expect(btn('Pause Clay Club')).toBeUndefined(); await tap('Try again'); expect(btn('Pause Clay Club')).toBeTruthy();
  });
});
