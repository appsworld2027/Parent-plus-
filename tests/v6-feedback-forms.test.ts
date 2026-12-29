// The feedback being written survives a reload on this phone, for this coach in this academy, and never a sign-out (SO-01). It is never sent from here.
import { describe, expect, it } from 'vitest';
import { choose, chosenIn, createForms, FORMS_KEY } from '../src/v6/students/formStore';
import type { Written } from '../src/v6/students/formStore';
import { begun, startFrom } from '../src/v6/students/fromReview';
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
describe('the form opens for the child it was asked for (QA-DEF-15062)', () => {
  const U = ['u1', 'a1', 'b1'] as const, opened = () => { const a = createForms(disk()); a.written(...U, 'k1', true); return a; };
  /** The coach taps a name in Feedback and, with `text`, writes; `ask`: "Share feedback for" that child is tapped somewhere else. */
  const tap = (a: ReturnType<typeof createForms>, who: string, text?: string) => { const w = a.turnTo(...U, who); if (text !== undefined) a.keep(...U, { ...w, form: { ...w.form, mode: 'type', text } }); return a.written(...U).form; };
  const ask = (a: ReturnType<typeof createForms>, who: string, text?: string) => { const w = a.written(...U, who, true); if (text !== undefined) a.keep(...U, { ...w, form: { ...w.form, mode: 'type', text } }); return a.written(...U).form; };
  it('also when another child was chosen in it before, with nothing written', () => { const a = opened(); tap(a, 'k2'); expect(ask(a, 'k1').who).toBe('k1'); });
  it('also when the whole group was chosen', () => { const a = opened(); tap(a, ''); expect(ask(a, 'k1').who).toBe('k1'); });
  it('words written for the other child wait for that child and never stand in this one’s form', () => {
    const a = opened(); tap(a, 'k2', 'For Mira'); expect(ask(a, 'k1')).toMatchObject({ who: 'k1', text: '' }); expect(ask(a, 'k2')).toMatchObject({ who: 'k2', text: 'For Mira' });
  });
  it('from a review too', () => { const a = opened(); tap(a, 'k2'); expect(begun(a.written, ...U, 'k1').form.who).toBe('k1'); });
  for (const other of ['k2', '']) it(`words that wait for ${other || 'the whole group'} come back at a tap on the name, and are never written over (review of P366, 1)`, () => {
    const a = opened(); tap(a, other, 'one'); expect(ask(a, 'k1').text).toBe(''); expect(tap(a, other)).toMatchObject({ who: other, text: 'one' }); a.keep(...U, { ...a.written(...U), form: { ...a.written(...U).form, text: 'one two' } });
    expect(ask(a, 'k1')).toMatchObject({ who: 'k1', text: '' }); expect(tap(a, other).text).toBe('one two');
  });
  it('nor by way of a third child, nor when they were begun on that child’s own page', () => {
    const a = createForms(disk()); ask(a, 'k2', 'for two'); ask(a, 'k3', 'for three'); expect(tap(a, 'k2')).toMatchObject({ who: 'k2', text: 'for two' }); expect(tap(a, 'k3')).toMatchObject({ who: 'k3', text: 'for three' }); expect(ask(a, 'k1').text).toBe(''); expect(ask(a, 'k2').text).toBe('for two'); expect(ask(a, 'k3').text).toBe('for three');
  });
  it('words of a child stay with that child when the name tapped next has words of its own', () => { const a = createForms(disk()); ask(a, 'k2', 'for two'); ask(a, 'k1', 'for one'); expect(tap(a, 'k2').text).toBe('for two'); expect(tap(a, 'k1').text).toBe('for one'); });
  it('all of it comes back after a reload', async () => { const d = disk(), a = createForms(d); ask(a, 'k2', 'for two'); ask(a, 'k1', 'for one'); await a.settled(); const b = createForms(d); await b.restore('u1', 'a1'); expect(ask(b, 'k2').text).toBe('for two'); expect(ask(b, 'k1').text).toBe('for one'); });
  it('a way back finds the child chosen there, with the words, also after a review began it and another child was asked for in between', () => {
    const a = createForms(disk()); a.keep(...U, startFrom(a.written(...U, 'k1'), 'k1', 's1', 'Aarav: calm.')); tap(a, 'k2', 'For Mira'); expect(a.openFor(...U, 'k2').form).toMatchObject({ who: 'k2', text: 'For Mira' });
    ask(a, 'k3', 'x'); expect(a.openFor(...U, 'k2').form).toMatchObject({ who: 'k2', text: 'For Mira' }); expect(tap(a, 'k1').text).toBe('Aarav: calm.'); expect(a.openFor(...U, '').form).toMatchObject({ who: '', text: '' });
  });
  it('each opening remembers its own chosen child, for each class', () => { const one = {}, next = {}; expect(chosenIn(one, 'b1')).toBeUndefined(); choose(one, 'b1', 'k2'); choose(one, 'b2', ''); expect([chosenIn(one, 'b1'), chosenIn(one, 'b2'), chosenIn(next, 'b1')]).toEqual(['k2', '', undefined]); });
  it('a message to write again never takes the place of words begun in that class; asked for twice, what was changed in it stays', () => {
    const a = createForms(disk()), again = (text = 'Given back') => a.again(...U, { form: { ...emptyForm('k2'), mode: 'type', text }, openedFor: '', replaces: 'm1' }); ask(a, 'k1', 'for one'); again(); expect(a.written(...U)).toMatchObject({ form: { who: 'k2', text: 'Given back' }, replaces: 'm1' });
    a.keep(...U, { ...a.written(...U), form: { ...a.written(...U).form, text: 'Better' } }); again(); expect(a.written(...U).form.text).toBe('Better'); expect(ask(a, 'k1').text).toBe('for one'); again(); expect(a.written(...U).form).toMatchObject({ who: 'k2', text: 'Better' });
  });
  it('and when that very child has words begun, both are kept', () => { const a = createForms(disk()); ask(a, 'k2', 'begun'); a.again(...U, { form: { ...emptyForm('k2'), mode: 'type', text: 'Given back' }, openedFor: '', replaces: 'm1' }); expect(a.written(...U).form.text).toBe('Given back'); a.forget(...U); expect(ask(a, 'k2').text).toBe('begun'); });
  it('a message that went takes away only itself: not what was changed in it since, nor another child’s words, and it is found where it waits', () => {
    const a = createForms(disk()), send = (id: string) => { const w = { ...a.written(...U), sendId: { id, words: 'w' } }; a.keep(...U, w); return w; };
    ask(a, 'k1', 'for one'); const one = send('m1'); ask(a, 'k2', 'for two'); a.forget(...U, one); expect(a.written(...U).form).toMatchObject({ who: 'k2', text: 'for two' }); expect(ask(a, 'k1').text).toBe('');
    ask(a, 'k1', 'again'); const again = send('m2'); a.keep(...U, { ...again, form: { ...again.form, text: 'again, and more' } }); a.forget(...U, again); expect(a.written(...U).form.text).toBe('again, and more');
  });
});

describe('QA-DEF-15064: a send that got no answer keeps its message number', () => {
  const U = ['u1', 'a1', 'b1'] as const, from = { review: 'n1', child: 'k1', text: 'Kept trying' }, number = { id: 'm1', words: 'k1 Kept trying', to: ['k1'] };
  const unanswered = (a: ReturnType<typeof createForms>) => a.keep(...U, typed('Kept trying', { from, sendId: number }));
  it('untouched words of a review wait with their number while another child is opened, also after a reload', async () => {
    const d = disk(), a = createForms(d); unanswered(a); a.written(...U, 'k2'); a.keep(...U, { ...a.written(...U), form: { ...emptyForm('k2'), mode: 'type', text: 'For Mira' } }); await a.settled();
    const b = createForms(d); await b.restore('u1', 'a1'); expect(b.written(...U, 'k1')).toMatchObject({ form: { who: 'k1', text: 'Kept trying' }, sendId: number }); expect(b.written(...U, 'k2')).toMatchObject({ form: { text: 'For Mira' } }); expect(b.written(...U).sendId).toBeUndefined();
  });
  it('and "Write to parent" from the same review finds that number again', () => {
    const a = createForms(disk()); unanswered(a); a.written(...U, 'k2'); expect(startFrom(a.written(...U, 'k1'), 'k1', 'n1', 'Kept trying')).toMatchObject({ form: { text: 'Kept trying' }, sendId: number });
  });
});

describe('QA-DEF-15065: an answer for a coach who signed out touches nothing of the coach who is here now', () => {
  const A = ['u1', 'a1', 'b1'] as const, B = ['u2', 'a1', 'b1'] as const, spoken = { draft: { here: true, draftId: 'phone-1', batchId: 'b1', createdAt: new Date().toISOString(), expiresAt: '', items: [{ id: 'i1', text: 'Tried hard', studentId: 'k1', nameUnclear: false, flag: null }] }, transcript: 'Tried hard', settled: {} } as unknown as NonNullable<Written['voice']>;
  const late: [string, (a: ReturnType<typeof createForms>, went: Written) => void][] = [['a message that was sent', (a, went) => a.forget(...A, went)], ['a form that is done with', a => a.forget(...A)], ['heard notes that were sent', a => a.sent('u1', 'a1', 'phone-1')], ['heard notes that are gone', a => a.gone('u1', 'a1', 'phone-1')]];
  it.each(late)('%s', async (_, answer) => {
    const d = disk(), a = createForms(d), went = typed('Lovely work', { sendId: { id: 'm1', words: 'w' } }); await a.restore('u1', 'a1'); a.keep(...A, went); await a.settled(); await a.wipe();
    await a.restore('u2', 'a1'); a.keep(...B, typed('Begun by the second coach')); a.keep('u2', 'a1', 'b2', typed('', { voice: spoken })); await a.settled(); answer(a, went); await a.settled();
    expect(a.written(...B).form.text).toBe('Begun by the second coach'); expect(a.written('u2', 'a1', 'b2').voice).toBeTruthy();
    const b = createForms(d); await b.restore('u2', 'a1'); expect(b.written(...B).form.text).toBe('Begun by the second coach'); expect(d.m.get(FORMS_KEY)).not.toContain('Lovely work');
  });
});

describe('QA-DEF-15063: a transcript that arrives while a typed message is being sent', () => {
  const U = ['u1', 'a1', 'b1'] as const, voice = (id: string) => ({ draft: { here: true, draftId: id, batchId: 'b1', createdAt: new Date().toISOString(), expiresAt: '', items: [{ id: `i-${id}`, text: 'Tried hard', studentId: 'k1', nameUnclear: false, flag: null }] }, transcript: 'Tried hard', settled: {} }) as unknown as NonNullable<Written['voice']>;
  const sending = (a: ReturnType<typeof createForms>, more: Partial<Written> = {}) => { const w = typed('Lovely work', { sendId: { id: 'm1', words: 'w' }, ...more }); a.keep(...U, w); return w; };
  it('the sent text goes from its form, and what was heard waits there, once', async () => {
    const d = disk(), a = createForms(d), went = sending(a); a.late(...U, voice('phone-1')); a.forget(...U, went); await a.settled();
    const b = createForms(d); await b.restore('u1', 'a1'); const now = b.written(...U); expect(now).toMatchObject({ form: { who: 'k1', mode: 'voice', text: '' }, voice: { transcript: 'Tried hard' } }); expect(now.sendId).toBeUndefined(); expect(now.from).toBeUndefined(); expect((await b.waiting('u1', 'a1')).map(x => x.draftId)).toEqual(['phone-1']);
  });
  it('also where the form waits, because another child was opened since', async () => {
    const a = createForms(disk()), went = sending(a); a.late(...U, voice('phone-1')); a.written(...U, 'k2'); a.forget(...U, went); const now = a.written(...U, 'k1'); expect(now.form.text).toBe(''); expect(now.voice?.transcript).toBe('Tried hard'); expect(await a.waiting('u1', 'a1')).toHaveLength(1);
  });
  it('only another way of writing was tapped: the sent text goes all the same', () => { const a = createForms(disk()), went = sending(a); a.keep(...U, { ...went, form: { ...went.form, mode: 'quick' } }); a.forget(...U, went); expect(a.written(...U).form.text).toBe(''); });
  it('a recording that was there before the send and a new one both wait', async () => { const a = createForms(disk()), went = sending(a, { voice: voice('phone-1') }); a.late(...U, voice('phone-2')); a.forget(...U, went); expect(a.written(...U).form.text).toBe(''); expect((await a.waiting('u1', 'a1')).map(x => x.draftId).sort()).toEqual(['phone-1', 'phone-2']); });
});

describe('QA-DEF-15066: words of a review that the coach cleared stay cleared', () => {
  const U = ['u1', 'a1', 'b1'] as const, from = { review: 'n1', child: 'k1', text: 'Kept trying' };
  const write = (a: ReturnType<typeof createForms>, review = 'n1', text = 'Kept trying') => { const w = startFrom(begun((...x) => a.written(...x), ...U, 'k1'), 'k1', review, text); a.keep(...U, w); return w.form.text; };
  const cleared = (a: ReturnType<typeof createForms>) => a.keep(...U, typed('', { from }));
  it('after another child was opened, also after a reload', async () => {
    const d = disk(), a = createForms(d); cleared(a); a.written(...U, 'k2'); a.keep(...U, { ...a.written(...U), form: { ...emptyForm('k2'), mode: 'type', text: 'For Mira' } }); await a.settled(); expect(write(a)).toBe('');
    const b = createForms(d); await b.restore('u1', 'a1'); b.written(...U, 'k2'); expect(write(b)).toBe(''); expect(b.written(...U, 'k2').form.text).toBe('For Mira');
  });
  it('after another child’s name was tapped in the form', () => { const a = createForms(disk()); cleared(a); a.turnTo(...U, 'k2'); expect(a.written(...U).form).toMatchObject({ who: 'k2', text: '' }); expect(write(a)).toBe(''); });
  it('another review still gives its own words', () => { const a = createForms(disk()); cleared(a); a.written(...U, 'k2'); expect(write(a, 'n2', 'Sang along')).toBe('Sang along'); });
  it('a cleared form is no waiting work: Feedback opened for no child does not bring it, and words typed for that child since are not hidden by it', () => {
    const a = createForms(disk()); cleared(a); a.written(...U, 'k2'); expect(a.written(...U, '', true).form.who).toBe('k2');
    a.written(...U, 'k1'); a.keep(...U, { ...a.written(...U), form: { ...emptyForm('k1'), mode: 'type', text: 'My own' } }); a.written(...U, 'k2'); a.written(...U, 'k3'); expect(a.written(...U, 'k1').form.text).toBe('My own');
  });
});

describe('each way of writing is a message of its own; a number stays until the server has answered (P377, 29 Dec 2026)', () => {
  const U = ['u1', 'a1', 'b1'] as const, first = (id: string, text: string, child = 'k1') => ({ id, words: `${child} ${text}`, to: [child] }), both = (mode: 'quick' | 'type'): Written => ({ form: { ...emptyForm('k1'), mode, skills: ['Focus'], text: 'Typed' }, openedFor: 'k1' });
  const send = (a: ReturnType<typeof createForms>, w: Written, id: string, text: string) => { a.keep(...U, w); return a.approve(...U, w, first(id, text)); };
  /** The open send of this form or of these very words. */
  const numberOf = (a: ReturnType<typeof createForms>, user: string, place: string, batch: string, w: Written, words: string) => a.open(user, place, batch, w, words.split(' ')[0]).find(x => x.words === words || x.id === w[w.form.mode === 'type' ? 'sendId' : 'quickId']?.id);
  it('Quick and Type have a number each', () => { const a = createForms(disk()); send(a, both('quick'), 'm1', 'Focus'); expect(numberOf(a, ...U, a.written(...U), 'k1 Focus')?.id).toBe('m1'); const typedNow = { ...a.written(...U), form: { ...a.written(...U).form, mode: 'type' as const } }; expect(numberOf(a, ...U, typedNow, 'k1 Typed')).toBeUndefined(); });
  it('words changed after an approval keep that number, words of another child do not have it', () => { const a = createForms(disk()); send(a, both('type'), 'm1', 'Typed'); expect(numberOf(a, ...U, a.written(...U), 'k1 Typed, and more')?.id).toBe('m1'); expect(numberOf(a, ...U, a.written(...U, 'k2'), 'k2 Typed')).toBeUndefined(); });
  it('earlier words are still known after changed words were refused under their number, also after a restart', async () => {
    const d = disk(), a = createForms(d), w = both('type'); send(a, w, 'm1', 'Typed'); a.approve(...U, a.written(...U), first('m1', 'Changed')); a.written(...U, 'k2'); await a.settled(); const b = createForms(d); await b.restore('u1', 'a1'); expect(b.open(...U, { form: { ...emptyForm('k1'), mode: 'type' }, openedFor: 'k1' }, 'k1')[0]?.id).toBe('m1');
  });
  it('"did not go" counts for its own try only: cleared words stay known while another try had no answer, also after a restart (P407, H1)', async () => {
    const opened = async (tries: boolean[], restart = false) => { const d = disk(); let a = createForms(d); a.keep(...U, typed('Typed')); for (const known of tries) { const now = a.written(...U), before = a.open(...U, now, 'k1')[0]; a.approve(...U, now, before ?? first('m1', 'Typed')); a.failed('u1', 'a1', 'm1', known); if (restart) { await a.settled(); a = createForms(d); await a.restore('u1', 'a1'); } }
      a.keep(...U, { ...a.written(...U), form: { ...a.written(...U).form, text: '' } }); return a.open(...U, a.written(...U), 'k1').map(x => x.id); };
    for (const restart of [false, true]) { expect(await opened([true, false], restart)).toEqual(['m1']); expect(await opened([false, true], restart)).toEqual(['m1']); expect(await opened([true, false, true], restart)).toEqual(['m1']); expect(await opened([true, true], restart)).toEqual([]); }
  });
  it('an answered number is forgotten, also in a form that was emptied during the send', () => {
    const a = createForms(disk()), went = send(a, typed('Typed'), 'm1', 'Typed'); a.keep(...U, { ...a.written(...U), form: { ...a.written(...U).form, text: '' } }); a.forget(...U, went); expect(numberOf(a, ...U, a.written(...U), 'k1 Typed')).toBeUndefined(); expect(numberOf(a, ...U, a.written(...U), 'k1 New')).toBeUndefined();
  });
  it('an emptied form gives no number of one child to another; words that go along take theirs with them', () => { const a = createForms(disk()); send(a, typed('Typed'), 'm1', 'Typed'); expect(a.turnTo(...U, 'k2').sendId?.id).toBe('m1'); a.turnTo(...U, 'k1'); a.keep(...U, { ...a.written(...U), form: { ...a.written(...U).form, text: '' } }); expect(a.turnTo(...U, 'k2').sendId).toBeUndefined(); });
  it('a sent Quick message leaves the words of a review in Type, and they are not marked as sent', () => { const a = createForms(disk()), from = { review: 'n1', child: 'k1', text: 'Typed' }, went = send(a, { ...both('quick'), from }, 'm1', 'Focus'); a.forget(...U, went); expect(a.written(...U)).toMatchObject({ form: { mode: 'type', text: 'Typed', skills: [] }, from }); expect(a.used('u1', 'a1', 'n1', 'k1')).toBe(false); });
  it('a number kept by the earlier version of the app counts for both ways', async () => {
    const d = disk(); d.m.set(FORMS_KEY, JSON.stringify({ owner: 'u1', places: { a1: { b1: { ...both('quick'), sendId: first('m1', 'Focus') } } } })); const a = createForms(d); await a.restore('u1', 'a1'); expect(numberOf(a, ...U, a.written(...U), 'k1 Focus')?.id).toBe('m1'); a.written(...U, 'k2'); expect(numberOf(a, ...U, a.written(...U), 'k1 Focus')?.id).toBe('m1');
  });
  it('another coach on this phone has none of it, and a sign-out leaves nothing', async () => { const d = disk(), a = createForms(d); send(a, typed('Typed'), 'm1', 'Typed'); await a.settled(); const b = createForms(d); await b.restore('u2', 'a1'); expect(numberOf(b, 'u2', 'a1', 'b1', typed('Typed'), 'k1 Typed')).toBeUndefined(); expect(d.m.size).toBe(0); a.keep(...U, typed('x')); await a.wipe(); expect(d.m.size).toBe(0); expect(numberOf(a, ...U, typed('Typed'), 'k1 Typed')).toBeUndefined(); });
  it('a number alone is no waiting work: nobody is asked about it at sign-out', async () => { const a = createForms(disk()); send(a, typed('Typed'), 'm1', 'Typed'); a.keep(...U, typed('')); a.written(...U, 'k2'); await a.settled(); expect(await a.any()).toBe(false); });
  it('damaged numbers on the phone are ignored', async () => { const d = disk(); d.m.set(FORMS_KEY, JSON.stringify({ owner: 'u1', places: {}, asked: { a1: { 'b1|k1 Typed': { id: 7 }, 'b1|k1 X': null } }, done: 'x' })); const a = createForms(d); await a.restore('u1', 'a1'); expect(numberOf(a, ...U, typed('Typed'), 'k1 Typed')).toBeUndefined(); });
  it('cleared words of one review stay cleared when another review of that child was opened in between (QA-DEF-15081)', () => { const a = createForms(disk()), from = { review: 'n1', child: 'k1', text: 'Kept trying' }; a.keep(...U, typed('', { from })); a.keep(...U, startFrom(a.written(...U), 'k1', 'n2', 'Sang along')); expect([a.used('u1', 'a1', 'n1', 'k1'), a.used('u1', 'a1', 'n2', 'k1')]).toEqual([true, false]); });
});
