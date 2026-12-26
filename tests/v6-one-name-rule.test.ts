// The app's side of supabase/candidates/202612231991_v6_one_name_rule.sql: every child of the academy, those who left too, and one rule for families and guests. V6-R-26, A8.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { checkPublicText } from '../src/coachpage';
import { learnerTokens } from '../src/coachpage/validate';
import { unsafeField } from '../src/creative/guard';
import { safeParentPreview } from '../src/learning/familyView';
import { shareGuard } from '../src/sharing/messages';
import { draftTimings } from '../src/v6/identity/facts';
import { sendSaved } from '../src/v6/students/ownerReview';
import { loadTodayRows } from '../src/v6/today/load';

const KIDS = ['कबीर', 'मीरा', 'Anne-Marie Roy'], TITLES = ['कबीरकी कक्षा', 'मीराचा वर्ग', 'Annemarie group'];
describe('what a guest may read', () => {
  it.each(TITLES)('%s names a child on the page, in a file and in a share message', title => {
    expect(checkPublicText(title, KIDS)?.kind).toBe('child'); expect(shareGuard(`Join ${title}`, '', KIDS)).toMatch(/learner names/);
    expect(unsafeField({ status: 'published', version: 1, url: '', coachName: 'Fictional Coach', activity: title, area: '', ageGroup: '', about: '', timings: [] } as never, KIDS)).toBe('activity');
  });
  it('the coach’s preview of the timings hides the same classes as the page', () => {
    const at = '2026-12-24T10:00:00Z', shown = draftTimings(TITLES.concat('Beginners').map((name, i) => ({ id: `b${i}`, name, archived_at: null })), [0, 1, 2, 3].map(i => ({ batch_id: `b${i}`, starts_at: at, ends_at: '2026-12-24T11:00:00Z', status: 'scheduled' })), 'Asia/Kolkata', KIDS, new Date('2026-12-23T10:00:00Z'));
    expect([...new Set(shown.map(x => x.label))].sort()).toEqual(['Beginners', 'Class group']); expect(shown).toHaveLength(4); // each hidden class stays one of its own (QA-DEF-13546)
  });
  it('ordinary text stays', () => { for (const text of ['Beginners', 'Clay for small hands', 'सोमवार की कक्षा']) expect(checkPublicText(text, KIDS), text).toBeNull(); });
  it('the list of name parts is as it was', () => expect(learnerTokens(['Anne-Marie Roy']).sort()).toEqual(['anne', 'marie', 'roy']));
});
/** Q280G-NRTY-01: a child with the coach's own first name stopped the card, the poster and the brochure. The rule is the database's own for a coach's name (coach_persona_name_check). */
describe('the coach’s own name on their own file', () => {
  const file = (over: object) => ({ status: 'published', version: 1, url: '', coachName: 'Ananya', ownName: 'Ananya Rao', activity: 'Drawing', area: 'Indiranagar', ageGroup: '5 – 12 years', about: '', timings: [], ...over }) as never;
  it.each([['Ananya', 'Ananya'], ['Ananya Rao', 'Ananya Rao'], ['Ananya', 'Ananya Kumar'], ['Ananya Rao', 'Kabir Rao'], ['अनन्या', 'अनन्या']])('"%s" is theirs, also with a child called %s', (coachName, child) => {
    expect(unsafeField(file({ coachName, ownName: coachName }), [child, 'Mira'])).toBeNull();
  });
  it('another child’s name beside it is refused, and so is a name that is not the one on the page', () => {
    for (const [coachName, ownName, child] of [['Ananya and Kabir', 'Ananya Rao', 'Kabir Sen'], ['Kabir', 'Ananya Rao', 'Kabir Sen'], ['Ananya Kumar', 'Ananya Rao', 'Ananya Kumar'], ['Ananya', undefined, 'Ananya']]) expect(unsafeField(file({ coachName, ownName }), [child!]), coachName).toBe('coachName');
  });
  it('a child whose name is one letter to the short check, or sounds like the coach’s, is still seen (review P266)', () => {
    for (const [coachName, ownName, child] of [['जो', 'Ananya', 'जो'], ['आरवी', 'आरव', 'आरवी'], ['Sai Ram', 'Ananya', 'Sairam']]) expect(unsafeField(file({ coachName, ownName }), [child]), coachName).toBe('coachName');
  });
  it('only as the coach’s name: the same word in any other detail is the child', () => {
    for (const field of ['activity', 'area', 'ageGroup', 'about'] as const) expect(unsafeField(file({ [field]: 'With Ananya' }), ['Ananya']), field).toBe(field);
    expect(unsafeField(file({ gains: ['Ananya draws'] }), ['Ananya'])).toBe('gains');
  });
  it('everything else is still asked of the name', () => { expect(unsafeField(file({ coachName: 'Ananya 98765 43210', ownName: 'Ananya 98765 43210' }), ['Ananya'])).toBe('coachName'); });
});
describe('a child who has left', () => {
  it('Today counts and offers only those who are there, and knows the names of all', async () => {
    const data: Record<string, unknown[]> = { batches: [{ id: 'b', name: 'Beginners', archived_at: null }], students: [{ id: 'k1', name: 'Mira', archived_at: null }, { id: 'k2', name: 'Kabir', archived_at: '2026-11-01' }], enrolments: [{ batch_id: 'b', student_id: 'k1', ends_on: null }, { batch_id: 'b', student_id: 'k2', ends_on: null }] };
    const from = (table: string) => { const q: any = { then: (ok: any) => Promise.resolve({ data: data[table] ?? [], error: null }).then(ok) }; for (const f of ['select', 'eq', 'neq', 'gte', 'lte', 'is', 'order', 'limit', 'range']) q[f] = () => q; q.maybeSingle = () => Promise.resolve({ data: null, error: null }); return q; };
    const rows = await loadTodayRows({ client: { from } as never, academyId: 'a', userId: 'u', timezone: 'Asia/Kolkata', now: new Date('2026-12-23T04:30:00Z') });
    expect([rows.studentCount, rows.studentNames, rows.batchStudents]).toEqual([1, ['Mira'], { b: 1 }]); expect(rows.everyone.map(k => k.name)).toEqual(['Mira', 'Kabir']);
  });
  it('a saved message that names them is not sent', async () => {
    const note = { id: 'n', batch: 'b', text: 'Mira finished what Kabir began.', revision: 1, oneChild: true, kids: ['k1'], coach: '' }, rpc = vi.fn();
    await expect(sendSaved('a', note, [{ id: 'k1', name: 'Mira' }, { id: 'k2', name: 'Kabir', left: true }], { rpc } as never)).rejects.toThrow('may not be sent'); expect(rpc).not.toHaveBeenCalled();
  });
  it('a parent’s preview holds an item that names another child in any spelling', () => {
    const items = [{ kind: 'update', text: 'Mira and कबीरकी team', childId: 'k1', approved: true, inApp: true }, { kind: 'update', text: 'Mira did well', childId: 'k1', approved: true, inApp: true }] as never;
    const r = safeParentPreview('k1', items, 'connected' as never, [{ id: 'k1', name: 'Mira' }, { id: 'k2', name: 'कबीर' }] as never); expect(JSON.stringify(r.items)).not.toMatch(/कबीर/);
  });
});
