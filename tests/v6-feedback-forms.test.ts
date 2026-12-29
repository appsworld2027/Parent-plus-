// The feedback being written survives a reload on this phone, for this coach in this academy, and never a sign-out (SO-01). It is never sent from here.
import { expect, it } from 'vitest';
import { createForms, FORMS_KEY } from '../src/v6/students/formStore';
import type { Written } from '../src/v6/students/formStore';
import { emptyForm } from '../src/v6/students/model';

const disk = () => { const m = new Map<string, string>(); return { m, getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v); }, removeItem: async (k: string) => { m.delete(k); } }; };
const typed = (text: string, more: Partial<Written> = {}): Written => ({ form: { ...emptyForm('k1'), mode: 'type', text }, openedFor: 'k1', ...more });

it('comes back after a reload, with the message it replaces and the id it was sent under', async () => {
  const d = disk(), a = createForms(d); a.keep('u1', 'a1', 'b1', typed('Aarav drew a cat', { replaces: 'old1', sendId: { id: 'm1', words: 'w' } })); await a.settled();
  const b = createForms(d); await b.restore('u1', 'a1'); expect(b.written('u1', 'a1', 'b1')).toMatchObject({ form: { text: 'Aarav drew a cat' }, replaces: 'old1', sendId: { id: 'm1' }, openedFor: 'k1' });
});
it('what the fields showed at Preview comes back with the words, and a damaged copy of it is not used', async () => {
  const d = disk(), a = createForms(d), offered = { topic: 'Catching', home: '', next: 'Rest', milestone: '' }; a.keep('u1', 'a1', 'b1', typed('One', { offered })); await a.settled(); const b = createForms(d); await b.restore('u1', 'a1'); expect(b.written('u1', 'a1', 'b1').offered).toEqual(offered);
  d.m.set(FORMS_KEY, d.m.get(FORMS_KEY)!.replace('"Catching"', '7')); const c = createForms(d); await c.restore('u1', 'a1'); expect(c.written('u1', 'a1', 'b1').offered).toBeUndefined();
});
it('a voice note and what was heard stay off the phone', async () => { const d = disk(), a = createForms(d); a.keep('u1', 'a1', 'b1', typed('Words', { voice: { draft: {} as never, transcript: 'secret words', settled: {} } })); await a.settled(); expect([...d.m.values()].join()).not.toContain('secret'); });
it('another coach, or the same coach in another academy, gets nothing; for another coach it is removed, in the first academy it stays (P358)', async () => {
  for (const [user, academy, left] of [['u2', 'a1', 0], ['u1', 'a2', 1]] as const) { const d = disk(), a = createForms(d); a.keep('u1', 'a1', 'b1', typed('Aarav drew')); await a.settled(); const b = createForms(d); await b.restore(user, academy); expect(b.written(user, academy, 'b1').form.text).toBe(''); expect(d.m.size).toBe(left); }
});
it('an untouched form is not kept; a sent one and signing out leave nothing', async () => {
  const d = disk(), a = createForms(d); a.keep('u1', 'a1', 'b1', { form: emptyForm(''), openedFor: '' }); await a.settled(); expect(d.m.size).toBe(0); expect(await a.any()).toBe(false);
  a.keep('u1', 'a1', 'b1', typed('One')); await a.settled(); expect(d.m.has(FORMS_KEY)).toBe(true); expect(await a.any()).toBe(true); a.forget('u1', 'a1', 'b1'); await a.settled(); expect(d.m.size).toBe(0);
  a.keep('u1', 'a1', 'b1', typed('Two')); await a.wipe(); expect(d.m.size).toBe(0); expect(a.written('u1', 'a1', 'b1').form.text).toBe('');
});
it('what is typed while the kept words are still being read wins, and a damaged store is ignored', async () => {
  const d = disk(), a = createForms(d); a.keep('u1', 'a1', 'b1', typed('Old')); await a.settled(); const b = createForms(d), reading = b.restore('u1', 'a1'); b.keep('u1', 'a1', 'b1', typed('New')); await reading; expect(b.written('u1', 'a1', 'b1').form.text).toBe('New'); await b.settled();
  d.m.set(FORMS_KEY, '{'); const c = createForms(d); await c.restore('u1', 'a1'); expect(c.written('u1', 'a1', 'b1').form.text).toBe('');
});
