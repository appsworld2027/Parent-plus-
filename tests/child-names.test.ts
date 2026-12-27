// V6-R-26, AGENTS.md A8: the one name check, and that nothing that can reach a family goes round it.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { splitByChild } from '../supabase/functions/voice-draft/splitByChild';
import { checkAnnouncementText } from '../src/messages/announcementSend';
import { childNamesOf, classNameForFamilies, mayNameAChild, namesAChild, type Names } from '../src/shared/childNames';
import { forFamily } from '../src/fees/receipt';
import { trialClassName } from '../src/trials/rules';
import { namesForGroup } from '../src/v6/classes/model';
import { namesInSaved } from '../src/v6/students/ownerReview';
import { otherChildRefusal, approveVoiceDraft } from '../src/voice/service';
import { CASES, LEFT_CASES } from './child-names-cases';

/** A door that asks: what the corpus calls a name never goes in silence, and nothing else is refused. */
const door = (r: Names, named: boolean, text: string) => { if (named) expect(r.certain || r.ask.length > 0, text).toBe(true); else expect(r.certain, text).toBe(false); };
const childNamed = (text: string, rows: { name: string; archived_at?: string | null }[]) => namesForGroup(text, rows).certain;
const kids = (names: string[]) => names.map((name, i) => ({ id: `k${i}`, name }));
describe('the rule', () => { it.each(CASES)('"%s" with %j for %j: %s', (text, names, own, named) => { expect(namesAChild(text, names, own)).toBe(named); }); });
describe('a child who has left is named only by a capital, where the script has them', () => {
  it.each(LEFT_CASES)('"%s" with %j: %s', (text, names, named) => { expect(namesAChild(text, names.map(name => ({ name, left: true })))).toBe(named); });
  it('at the doors of the app, from the rows they read', () => {
    const joy = { id: 'k9', name: 'Joy Paint' }, gone = [{ ...joy, left: true }], row = [{ ...joy, archived_at: '2026-11-01' }], fine = 'This class is a joy to teach.', names = 'Joy left us her brushes.', mira = { id: 'k1', name: 'Mira' };
    expect([childNamed(fine, row), childNamed(names, row), childNamed(fine, [{ ...joy, archived_at: null }])]).toEqual([false, true, true]);
    expect([otherChildRefusal({ studentId: 'k1', text: fine }, [mira, ...gone]), !!otherChildRefusal({ studentId: 'k1', text: names }, [mira, ...gone])]).toEqual([null, true]);
    expect([trialClassName('Joy of clay', childNamesOf(row)), trialClassName('The joy of clay', childNamesOf(row))]).toEqual(['our class', 'The joy of clay']);
    expect(forFamily({ batch_name: 'We paint' }, row).batch_name).toBe('We paint'); expect(forFamily({ batch_name: 'Joy and friends' }, row).batch_name).toBe('Your class');
  });
});
describe('every door uses it', () => {
  const group = CASES.filter(c => c[2] === null && c[0] && c[1].length), one = CASES.filter(c => c[2] !== null);
  it('class messages, old and new', () => { for (const [text, names, , named] of group) { door(namesForGroup(text, kids(names)), named, text); if (!/[{}]/.test(text)) expect(!!checkAnnouncementText(text, names), text).toBe(mayNameAChild(text, names)); } });
  it('a note for one child, and a message the owner sends', () => {
    for (const [text, names, own, named] of one) { const all = kids(names), id = all.find(k => k.name === own)!.id; const saved = namesInSaved({ id: 'n', batch: 'b', text, revision: 1, oneChild: true, kids: [id], coach: '' }, all); door(saved, named, text); expect(!!otherChildRefusal({ studentId: id, text }, all), text).toBe(saved.certain || saved.ask.length > 0); }
    for (const [text, names, , named] of group) door(namesInSaved({ id: 'n', batch: 'b', text, revision: 1, oneChild: false, kids: ['k0'], coach: '' }, kids(names)), named, text);
  });
  it('a group note from the form or from voice: nothing is asked of the server', async () => {
    for (const [text, names] of group.filter(c => c[3])) { const calls: string[] = []; await expect(approveVoiceDraft({ academy: 'a', batch: 'b', draftId: null, batchStudents: kids(names), items: [{ id: 'i', studentId: null, scope: 'batch', text, decision: 'approve' }] }, { pending: async () => [], rpc: async n => { calls.push(n); return { data: null, error: null }; } }), text).rejects.toThrow(); expect(calls).toEqual([]); }
  });
  it('no refusal says the name', async () => { for (const [text, names, own] of CASES.filter(c => c[3])) { const all = kids(names), said = [otherChildRefusal({ studentId: all.find(k => k.name === own)?.id ?? 'x', text }, all), checkAnnouncementText(text, names)].join(' '); for (const n of names) for (const part of n.split(/[\s.]+/).filter(p => p.length > 1 && !/^(an|will|hi|a\+b|class|group|new|batch)$/i.test(p))) expect(said.toLowerCase().split(/[^\p{L}\p{M}]+/u), `${n}: ${said}`).not.toContain(part.toLowerCase()); } });
  it('no second name check is written anywhere on these paths', () => {
    const files = (d: string): string[] => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []; });
    for (const f of [...files('src/v6'), ...files('src/messages'), 'src/voice/service.ts']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/split\(\/\\s\+\/\)\[0\][^;]*(RegExp|includes|test)\(/);
  });
});
describe('a class name in a notice (finding 14)', () => { it('is left out when it names a child', () => { expect(classNameForFamilies('Mira and Kabir', ['Mira S', 'Kabir'])).toBe('your class'); expect(classNameForFamilies('Beginners', ['Mira S'])).toBe('Beginners'); }); });
describe('splitting what was said by child (findings 19 and 27)', () => {
  it('"S. Anand" is found as Anand; "Om" is found; an accent makes no difference', () => { const all = kids(['S. Anand', 'Om', 'Zoë']); expect(splitByChild('Anand held the pose. Om jumped far. Zoe sang.', all).items.map(i => [i.studentId, i.text])).toEqual([['k0', 'Anand held the pose.'], ['k1', 'Om jumped far.'], ['k2', 'Zoe sang.']]); expect(splitByChild('S. Anand held the pose.', all).items).toEqual([{ studentId: 'k0', text: 'S. Anand held the pose.' }]); });
  it('"joy" in lower case is not Joy; "Joy" is', () => { const all = kids(['Joy', 'Will']); expect(splitByChild('Everyone was a joy to teach. Everyone will draw.', all)).toMatchObject({ items: [], batch: 'Everyone was a joy to teach. Everyone will draw.' }); expect(splitByChild('Joy sang well. Will ran.', all).items.map(i => i.studentId)).toEqual(['k0', 'k1']); });
  it('a sentence about everyone that names a child by the last name is never a group note', () => { expect(splitByChild('Everyone clapped for Anand.', kids(['S. Anand', 'Mira'])).batch).toBe(''); });
  it('two children who share a last name are asked about, not guessed', () => { const r = splitByChild('Rao tried hard.', kids(['Aarav Rao', 'Diya Rao'])); expect(r.items).toEqual([]); expect(r.unassigned).toBe('Rao tried hard.'); });
});
