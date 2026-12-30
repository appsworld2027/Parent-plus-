// The feedback being written, kept while the coach goes to the preview and back, and on this phone so a reload does not lose it (QA-DEF-13304).
// It holds words about a child: for one coach, each academy apart; removed when it is sent, when another coach signs in and at every sign-out (SO-01). Of Voice the words are kept, never the sound; a voice note of the server (before V6.6) stays there.
// Nothing is sent from here: a message leaves only by the coach's own Approve and send.
import type { StorageDriver } from '../../auth/storage';
import type { PendingDraft } from '../../voice/service';
import { emptyForm, type Form, type Suggested } from './model';
import { newId } from './newId';
import type { First } from './send';
import { isHarm, isHere, type SpokenDraft } from './onPhone';

/** One send: made at Approve, ended as soon as it is known that it went. `refused`: known not to have gone; its words may only be put right in their own form. `unsure`: an earlier try under this number had no answer and may have gone, whatever becomes of a later one (P407, H1). */
export type Send = First & { batch: string; refused?: true; unsure?: true };
export const FORMS_KEY = 'parentplus.feedback-forms.v1';
/** `gone`: these words went, and the coach was told so elsewhere: approving them here says it first (P401). */
export type Numbered = First & { gone?: true };
export type Written = { form: Form; /** What the empty fields showed when Preview was pressed: the message is made of exactly that. */ offered?: Suggested; /** The child the form was opened for, so opening it for another starts afresh. */ openedFor: string; /** The message the owner gave back, which these words replace. */ replaces?: string; /** The class date whose review gave the first words, the child they are about, and those words ('' when it only had lines that were kept back), and the ids of the lines the coach added (fromReview.ts). */ from?: { review: string; child: string; text: string; added?: string[] }; /** The number of the typed words, and the one of the Quick choices: each way of writing is a message of its own (P377, 29 Dec 2026). Given when the writing begins, so a second window with a copy of it sends under the same one; `words` stays empty until it was approved, and the number ends with that send (P401). */ sendId?: Numbered; quickId?: Numbered; voice?: { draft: PendingDraft; transcript: string; /** Item id to child id, where the coach settled an unclear name. */ settled: Record<string, string> } };
type Forms = Map<string, Written>;
type Kept = { owner: string; /** By academy. */ places: Record<string, Record<string, Written>>; /** By academy: the sends without a known answer (P401). The name begins with the class. */ asked?: Record<string, Record<string, Omit<Send, 'batch'>>>; /** Reviews and their child whose words were sent or cleared, and `line` with the id of a line the coach added to a message that was sent. No words. */ done?: string[] };
const DONE_MAX = 1000;
const isFirst = (v: unknown): v is First => typeof (v as First | null)?.id === 'string' && typeof (v as First).words === 'string';
/** Quick's part of the form. */
const chose = (f: Form) => !!(f.skills.length || f.conf || f.eff || f.topic !== undefined || f.next !== undefined || f.home !== undefined || f.milestone);
/** What stands in one way of writing: Type's words or Quick's choices. */
const partOf = (f: Form, typed: boolean) => (typed ? f.text : JSON.stringify([f.skills, f.conf, f.eff, f.topic, f.next, f.home, f.milestone]));
/** Under which name its number stands. */
export const numberIn = (w: Written) => (w.form.mode === 'type' ? 'sendId' as const : 'quickId' as const);
/** The number after a finished one, for this child and this way of writing: the same in every window that has a copy of the form. */
export const nextId = (id: string, child: string, at: 'sendId' | 'quickId') => (/^[0-9a-f-]{36}$/.test(id) ? id.slice(0, -12) + ([...child, ...at].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 2 ** 40, parseInt(id.slice(-12), 16) % 2 ** 40 + 1)).toString(16).padStart(12, '0') : newId());
/** With a number for what has just been begun. */
export const numbered = (w: Written): Written => ({ ...w, ...(w.form.text && !w.sendId && { sendId: { id: newId(), words: '' } }), ...(chose(w.form) && !w.quickId && { quickId: { id: newId(), words: '' } }) });
/** Anything a coach would miss: more than who it is for and how it is written. */
export const worth = ({ form: f }: Written) => chose(f) || !!f.text;
/** What was heard, split on this phone: nowhere else is it kept (QA-DEF-15048). */
const heard = (w: Written) => (isHere(w.voice?.draft) ? w.voice : undefined);
const isHeard = (v: Written['voice']) => isHere(v?.draft) && typeof v?.transcript === 'string' && !!v.settled && typeof v.settled === 'object' && typeof v.draft.draftId === 'string' && Array.isArray(v.draft.items) && v.draft.items.every(i => typeof i?.id === 'string' && typeof i.text === 'string');
/** Something of the coach's own: written, chosen or heard. */
export const busy = (w: Written) => worth(w) || !!w.voice;
/** Only the words that a review gave, exactly as they came. Once they were approved they carry a message number, which the review cannot give again: without it a second try could reach the parent twice (QA-DEF-15064). */
export const untouched = (w: Written) => !!w.from?.text && !w.sendId?.words && !w.sendId?.gone && w.form.mode === 'type' && w.form.text === w.from.text && !w.voice && !worth({ ...w, form: { ...w.form, text: '' } });
/** The review gave words to this form, by itself or by the coach's tap on a line: they are about its child alone. */
const given = (from: Written['from']) => !!from && (!!from.text || !!from.added?.length);
const isWritten = (v: unknown): v is Written => { const f = (v as Written | null)?.form; return !!f && ['mode', 'who', 'conf', 'eff', 'milestone', 'text'].every(k => typeof f[k as 'text'] === 'string') && Array.isArray(f.skills) && Object.values((v as Written).offered ?? {}).every(x => typeof x === 'string'); };

/** A line about harm stays this long, as an unfinished class review does (P314, 29 Dec 2026). */
const HARM_MS = 24 * 3600_000;
type Voice = NonNullable<Written['voice']>;
const only = (v: Voice, keep: (flag: string | null | undefined) => boolean): Voice | undefined => { const items = v.draft.items.filter(i => keep(i.flag)); return items.length ? { ...v, draft: { ...v.draft, items }, transcript: items.map(i => i.text).join(' ') } : undefined; };
/** Heard words that no form holds: an earlier recording of the class, or the lines about harm whose notes were sent. Each under a name of its own. */
const apart = (draft: string) => `heard ${draft}`;
/** Something else takes its place, or its form is done with: what was heard there waits on, whole, with the names the coach settled. It goes only when it is sent, removed, or at a sign-out (P358). */
const setAside = (forms: Forms, was: Written | undefined, voice?: Written['voice']) => { const v = was && heard(was); if (v && v.draft.draftId !== voice?.draft.draftId) forms.set(apart(v.draft.draftId), { form: emptyForm(''), openedFor: '', voice: v }); };

const choices = new WeakMap<object, Map<string, string>>();
/** Whom the coach chose in one opening of the screen, for each class. The shell makes a new `params` for every opening and gives the same one back on the way back (nav.ts): so a new opening is about the child it names, and Edit or Back finds the child chosen there (QA-DEF-15062). */
export const choose = (params: object, batch: string, who: string) => { const all = choices.get(params) ?? new Map<string, string>(); choices.set(params, all); all.set(batch, who); };
/** '' is the whole group; undefined: nobody was chosen in this opening yet. */
export const chosenIn = (params: object, batch: string): string | undefined => choices.get(params)?.get(batch);

export function createForms(store: StorageDriver, clock: () => number = Date.now) {
  let owner = '', loaded = false, queue: Promise<unknown> = Promise.resolve(); const places = new Map<string, Forms>(), sent = new Set<string>(), watching = new Set<() => void>();
  /** The sends whose answer is not known, by number, whatever becomes of the form: cleared, another child opened, the app started again (P401). `ended`: numbers that are never used again. `running`: their answer may still come. */
  const asked = new Map<string, Map<string, Send>>(), ended = new Set<string>(), running = new Map<string, { answer: Promise<void>; done: () => void }>();
  const askedIn = (place: string) => { let all = asked.get(place); if (!all) asked.set(place, all = new Map()); return all; };
  const answered = (id: string) => { running.get(id)?.done(); running.delete(id); };
  /** A form keeps no number of a send that ended, nor one of words that were cleared. */
  const without = (w: Written): Written => { const next = { ...w }; const over = (x?: Numbered) => !!x && !x.gone && ended.has(x.id); if (!w.form.text) delete next.sendId; else if (over(w.sendId)) next.sendId = { id: nextId(w.sendId!.id, w.form.who, 'sendId'), words: '' }; if (!chose(w.form)) delete next.quickId; else if (over(w.quickId)) next.quickId = { id: nextId(w.quickId!.id, w.form.who, 'quickId'), words: '' }; return next; };
  const holds = (forms: Forms, id: string) => [...forms.values()].some(w => w.sendId?.id === id || w.quickId?.id === id);
  /** This send is over: its words leave the phone, its number leaves every form. */
  const end = (place: string, id: string) => { ended.add(id); askedIn(place).delete(id); const forms = places.get(place); if (forms) for (const [key, w] of forms) if (w.sendId?.id === id || w.quickId?.id === id) forms.set(key, without(w)); };
  /** A refused send is only about the words that still stand in a form. */
  const tidy = (place: string) => { for (const [id, x] of askedIn(place)) if (x.refused && !holds(places.get(place) ?? new Map(), id)) askedIn(place).delete(id); };
  const clear = () => { places.clear(); sent.clear(); asked.clear(); loaded = false; };
  const isCleared = ({ from, form }: Written) => !!from?.text && !form.text && from.child === form.who;
  /** Where the words about one child wait while the class's form is about another; what was put there first comes back first. */
  const besides = (batch: string, who: string) => `${batch}|${who}`;
  /** Words, before the mark that there are none. */
  const waitsFor = (forms: Forms, batch: string, who: string) => { const key = besides(batch, who), all = [...forms.keys()].filter(k => k === key || k.startsWith(`${key}|`)); return all.find(k => busy(forms.get(k)!)) ?? all[0]; };
  /** The coach emptied what a review gave for this child: that is remembered under the child, or the review would give it again (QA-DEF-15066). It is no waiting work. A review that only had lines kept back stays known there too (P454). */
  const markCleared = (forms: Forms, batch: string, w: Written) => { const { from, form } = w; if (!from || from.child !== form.who) return; if (isCleared(w)) sent.add(`${from.review} ${from.child}`); forms.set(`${besides(batch, form.who)}|0`, { form: { ...emptyForm(form.who), mode: 'type' }, openedFor: form.who, from }); };
  /** What the coach began waits under its own child, beside anything that waits there already: never over it (QA-DEF-15062). */
  const park = (forms: Forms, batch: string, w: Written | undefined) => { if (!w) return; if (!busy(w)) { markCleared(forms, batch, w); return; } const place = besides(batch, w.form.who); let key = place; for (let n = 2; forms.has(key); n++) key = `${place}|${n}`; const v = heard(w); if (v) forms.delete(apart(v.draft.draftId)); /* one recording waits in one place */ forms.set(key, { ...w, openedFor: w.form.who }); };
  /** The class's form is now about this child, or the whole group: with what was begun for them, else afresh. Untouched words of a review need not wait, the review gives them again. */
  const about = (forms: Forms, batch: string, who: string): Written => {
    const now = forms.get(batch), same = now?.form.who === who, key = waitsFor(forms, batch, who); if (now && same && (busy(now) || now.from || !key)) return now;
    if (now && !same && !untouched(now)) park(forms, batch, now);
    const next = key ? forms.get(key)! : { form: emptyForm(who), openedFor: who }; if (key) forms.delete(key); forms.set(batch, next); return next;
  };
  /** An answer that came after this coach signed out, perhaps with another one here now: it changes nothing. `mine` would hand the forms over to them again and clear what the coach here has begun (QA-DEF-15065). */
  const away = (user: string) => user !== owner;
  const next = <T,>(work: () => Promise<T>): Promise<T> => { const run = queue.then(work); queue = run.catch(() => undefined); return run; };
  /** Another account on this phone never sees them; another academy of the same coach has its own place, and the first one's stays (P358). */
  const mine = (user: string, place: string): Forms => { if (user !== owner) { clear(); owner = user; } let forms = places.get(place); if (!forms) places.set(place, forms = new Map()); return forms; };
  /** What the phone kept for this coach, once: also before the first write, or that would write over another academy's words. */
  const load = async () => {
    if (loaded || !owner) return; const user = owner, raw = await store.getItem(FORMS_KEY); if (user !== owner) return; loaded = true; if (!raw) return;
    let kept: Partial<Kept> & { academy?: string; forms?: Record<string, Written> } = {}; try { kept = JSON.parse(raw) as Kept; } catch { /* damaged: removed below */ }
    if (kept?.owner !== user) { await store.removeItem(FORMS_KEY); return; }
    for (const [place, all] of Object.entries(kept.places ?? (kept.academy ? { [kept.academy]: kept.forms ?? {} } : {}))) { const forms = mine(user, place); for (const [batch, w] of Object.entries(all ?? {})) { if (!isWritten(w)) continue; const whole = isHeard(w.voice) ? w : { ...w, voice: undefined }; if (forms.has(batch)) setAside(forms, whole, forms.get(batch)!.voice); else forms.set(batch, whole); } }
    for (const d of Array.isArray(kept.done) ? kept.done : []) if (typeof d === 'string') sent.add(d);
    for (const [place, all] of Object.entries(kept.asked ?? {})) for (const [key, first] of Object.entries(all ?? {})) if (isFirst(first) && !askedIn(place).has(first.id) && !ended.has(first.id)) askedIn(place).set(first.id, { ...first, batch: key.split('|')[0] });
    // Kept by an earlier version of the app: one number for the whole form.
    if (!kept.asked) for (const [place, forms] of places) for (const [key, w] of forms) if (isFirst(w.sendId) && w.sendId.words) { if (!askedIn(place).has(w.sendId.id)) askedIn(place).set(w.sendId.id, { ...w.sendId, batch: key.split('|')[0] }); forms.set(key, { quickId: w.sendId, ...w }); }
  };
  /** Without its voice; a form in which nothing else stands goes. */
  const strip = (forms: Forms, key: string, w: Written, voice?: Voice) => { const { voice: _, ...rest } = w; if (voice || worth(rest) || rest.from) forms.set(key, { ...rest, ...(voice && { voice }) }); else forms.delete(key); };
  /** True when something about harm was old enough to go. */
  const aged = () => { let some = false; for (const forms of places.values()) for (const [key, w] of [...forms]) { const v = heard(w); if (!v || !v.draft.items.some(i => isHarm(i.flag)) || clock() - Date.parse(v.draft.createdAt) < HARM_MS) continue; some = true; strip(forms, key, w, only(v, f => !isHarm(f))); } return some; };
  const write = () => void next(async () => {
    await load(); aged(); const keep = [...places].map(([place, forms]) => [place, Object.fromEntries([...forms].filter(([, w]) => worth(w) || !!w.from || !!heard(w)).map(([batch, w]) => [batch, { ...w, voice: heard(w) }]))] as const).filter(([, forms]) => Object.keys(forms).length);
    const waits = [...asked].filter(([, all]) => all.size).map(([place, all]) => [place, Object.fromEntries([...all.values()].map(({ batch, ...first }) => [`${batch}|${first.id}`, first]))] as const);
    if (keep.length || waits.length || sent.size) await store.setItem(FORMS_KEY, JSON.stringify({ owner, places: Object.fromEntries(keep), asked: Object.fromEntries(waits), done: [...sent].slice(-DONE_MAX) } satisfies Kept)); else await store.removeItem(FORMS_KEY);
  }).catch(() => undefined); // no room on the phone: it is still in memory
  return {
    /** Once per opening of the screen, before the first form is shown. */
    restore: (user: string, place: string) => { mine(user, place); return next(load).catch(() => undefined).then(() => { if (user === owner && aged()) write(); }); },
    written(user: string, place: string, batch: string, /** The child it is asked for; left out: whatever stands there. */ openFor = '', /** Feedback itself: with an empty form, words that waited come back. Never where a message is approved. */ back = false): Written {
      const forms = mine(user, place), now = forms.get(batch); if (openFor) return about(forms, batch, openFor);
      if (back && !(now && (busy(now) || now.from))) { const key = [besides(batch, ''), ...forms.keys()].find(k => k.startsWith(`${batch}|`) && forms.has(k) && busy(forms.get(k)!)); if (key) { const w = forms.get(key)!; forms.delete(key); forms.set(batch, w); return w; } }
      if (now) return now; const fresh: Written = { form: emptyForm(''), openedFor: '' }; forms.set(batch, fresh); return fresh;
    },
    /** The way back to an opening in which this child, or the whole group (''), was chosen. */
    openFor: (user: string, place: string, batch: string, who: string): Written => about(mine(user, place), batch, who),
    /** A message the owner gave back is written again (`replaces`): beside what was begun in that class, never over it. Already being written, it is that one, as the coach left it. */
    again(user: string, place: string, batch: string, w: Written) {
      const forms = mine(user, place), key = [...forms.keys()].find(k => (k === batch || k.startsWith(`${batch}|`)) && forms.get(k)!.replaces === w.replaces && worth(forms.get(k)!)); if (key === batch) return;
      const next = key ? forms.get(key)! : w, was = forms.get(batch); if (key) forms.delete(key); if (was && !untouched(was)) park(forms, batch, was); forms.set(batch, next); write();
    },
    /** Another child, or the whole group, is chosen for the message. Words a review gave about one child, changed or not, stay with that child, and so do any words when others wait for the one chosen now: those come back. Else words go along, as before V6.6. */
    turnTo(user: string, place: string, batch: string, who: string): Written {
      const forms = mine(user, place), now = forms.get(batch) ?? { form: emptyForm(who), openedFor: who }, own = now.form.who; if (own === who) return now;
      const theirs = given(now.from) && now.from!.child === own && !!now.form.text, key = waitsFor(forms, batch, who), words = !!key && busy(forms.get(key)!); let next: Written = { ...now, form: { ...now.form, who } }; if (!now.form.text || !now.sendId?.words) delete next.sendId; if (!chose(now.form) || !now.quickId?.words) delete next.quickId; // a number goes along only with words that were approved: a second window may have sent under the other, to the first child
      if (now.from?.child === own && !theirs) { markCleared(forms, batch, now); delete next.from; }
      if (theirs || words) { park(forms, batch, now); next = key ? forms.get(key)! : { form: { ...emptyForm(who), mode: 'type' }, openedFor: who }; if (key) forms.delete(key); }
      const aside = `${besides(batch, who)}|0`, back = !next.from && forms.get(aside)?.from; if (back) { next = { ...next, from: { ...back, text: '' } }; forms.delete(aside); } // the lines its review kept back are there again
      next = numbered(next); forms.set(batch, next); write(); return next;
    },
    keep(user: string, place: string, batch: string, w: Written) { const forms = mine(user, place), was = forms.get(batch); if (was?.from && was.from.review !== w.from?.review && isCleared(was)) sent.add(`${was.from.review} ${was.from.child}`); setAside(forms, was, w.voice); forms.set(batch, without(w)); tidy(place); write(); },
    /** The sends that have to be settled before these words go: the one of this very form first, then what is still open for the same child, in whatever class and way it was written, or for the same group. */
    open(user: string, place: string, batch: string, w: Written, child: string): Send[] {
      mine(user, place); const own = w[numberIn(w)]?.id, all = [...askedIn(place).values()];
      return [...all.filter(x => x.id === own), ...all.filter(x => x.id !== own && !x.refused && x.words.startsWith(`${child} `) && (!!child || x.batch === batch))];
    },
    /** The coach approved what stands in the way of writing `w.form.mode` names, and it goes to the server now. Gives back what `forget` needs. */
    approve(user: string, place: string, batch: string, w: Written, { refused: _refused, unsure: _unsure, ...first }: First & Partial<Send>): Written {
      const before = askedIn(place).get(first.id), forms = mine(user, place), at = numberIn(w), now = { ...(forms.get(batch) ?? w), [at]: first }; // the other way keeps the number too when these words take it over: only so is it known where the first words still stand
      // A new try: that the last one did not go says nothing about this one.
      forms.set(batch, now); askedIn(place).set(first.id, { ...first, batch, ...(before && (before.unsure || !before.refused) && { unsure: true }) }); answered(first.id); let done = () => {}; const answer = new Promise<void>(ok => { done = ok; }); running.set(first.id, { answer, done }); write(); return { ...w, [at]: first };
    },
    /** Its answer may still be on the way: waited for, but not for ever. True: it went, and is over. */
    async wait(id: string, ms = 10_000) { const on = running.get(id); if (on) { let timer: ReturnType<typeof setTimeout> | undefined; await Promise.race([on.answer, new Promise<void>(ok => { timer = setTimeout(ok, ms); })]); clearTimeout(timer); } return ended.has(id); },
    /** It was stopped, or the server said that it went: it is over, and what stands in the form is not that message any more. */
    over(user: string, place: string, id: string, /** It went, and the coach is told so while approving this. Wherever else its number stands, in the other way of writing or in another form, may be its words: those say it too before they go. */ told?: { batch: string; w: Written }) {
      answered(id); if (away(user)) return; const forms = places.get(place) ?? new Map<string, Written>();
      for (const key of [...forms.keys()]) for (const at of ['sendId', 'quickId'] as const) { const w = forms.get(key)!; if (w[at]?.id === id) forms.set(key, { ...w, [at]: told && (key !== told.batch || at !== numberIn(told.w)) ? { id, words: '', gone: true } : { id: nextId(id, w.form.who, at), words: '' } }); }
      end(place, id); write(); watching.forEach(f => f()); },
    /** The send came back without having gone. `known`: that is certain of this try; else nobody knows, and it stays open, as it does when an earlier try had no answer. */
    failed(user: string, place: string, id: string, known: boolean) { answered(id); const x = askedIn(place).get(id); if (away(user) || !known || !x || x.unsure) return; askedIn(place).set(id, { ...x, refused: true }); tidy(place); write(); },
    /** An open form is read again after an answer: what was sent goes from the screen too, or the next letter would put it back. */
    onAnswer: (heardOf: () => void) => { watching.add(heardOf); return () => { watching.delete(heardOf); }; },
    /** What was heard after the coach left the screen: put with their writing, unless they have signed out or somebody else is here. */
    late(user: string, place: string, batch: string, voice: NonNullable<Written['voice']>) { if (away(user)) return; const forms = mine(user, place), now = forms.get(batch) ?? { form: emptyForm(''), openedFor: '' }; setAside(forms, now, voice); forms.set(batch, { ...now, voice, form: { ...now.form, mode: 'voice' } }); write(); },
    /** What was heard and has not been sent: for Home, the bell and Review, with the names the coach settled. */
    async waiting(user: string, place: string): Promise<SpokenDraft[]> {
      if (owner && user !== owner) return []; await this.restore(user, place); if (user !== owner) return []; if (aged()) write(); // a late answer never touches what another coach has here
      return [...mine(user, place).values()].flatMap(w => { const v = heard(w); return v && isHere(v.draft) ? [{ ...v.draft, items: v.draft.items.map(i => (v.settled[i.id] ? { ...i, studentId: v.settled[i.id], nameUnclear: false } : i)) }] : []; });
    },
    /** These heard words were sent or thrown away: they wait nowhere, and what was typed beside them stays. */
    gone(user: string, place: string, draft: string) {
      if (away(user)) return;
      const forms = mine(user, place); for (const [key, w] of forms) if (w.voice?.draft.draftId === draft) strip(forms, key, w);
      write();
    },
    /** The notes of this draft were sent, or closed without sending; what is about harm waits on, for the coach alone, until they remove it. */
    sent(user: string, place: string, draft: string) {
      if (away(user)) return;
      const forms = mine(user, place), v = [...forms.values()].map(heard).find(x => x?.draft.draftId === draft), harm = v && only(v, isHarm); this.gone(user, place, draft); if (harm) { forms.set(apart(draft), { form: emptyForm(''), openedFor: '', voice: harm }); write(); }
    },
    /** The class's form is done with. `went`: the message that was sent, which may be answered long after the coach went on: only the part that was sent goes, wherever it waits. What was changed in it since stays, and so does what the
     *  coach wrote in another way or for another child, and what was heard (QA-DEF-15063, 15077). */
    forget(user: string, place: string, batch: string, went?: Written) {
      const at = went && numberIn(went), id = at && went[at]?.id; if (id) answered(id); if (away(user)) return;
      const forms = mine(user, place), typed = went?.form.mode === 'type', from = went ? (typed ? went.from : undefined) : forms.get(batch)?.from; if (from && given(from)) sent.add(`${from.review} ${from.child}`); from?.added?.forEach(id => sent.add(`line ${id}`));
      if (!went || !at) { setAside(forms, forms.get(batch)); forms.delete(batch); write(); return; }
      for (const [key, w] of [...forms]) {
        if ((key !== batch && !key.startsWith(`${batch}|`)) || w.form.who !== went.form.who || w[at]?.id !== id || ![partOf(went.form, typed), partOf(emptyForm(), typed)].includes(partOf(w.form, typed))) continue; // sent, or emptied meanwhile: then only the number goes
        const f = w.form, rest: Written = { ...w, form: typed ? { ...f, text: '' } : { ...emptyForm(f.who), mode: f.mode, text: f.text } }; delete rest[at]; if (typed) { delete rest.from; delete rest.replaces; } else delete rest.offered;
        if (!busy(rest)) { forms.delete(key); markCleared(forms, batch, rest); continue; }
        const there = { quick: chose(rest.form), type: !!rest.form.text, voice: !!rest.voice }; if (!there[f.mode]) rest.form.mode = there.type ? 'type' : there.quick ? 'quick' : 'voice'; forms.set(key, rest);
      }
      if (id) end(place, id); write(); watching.forEach(f => f());
    },
    /** The words of this review were sent, given to the owner, or cleared already: they are not filled in a second time, also after the app was started again (QA-DEF-15079). Known once `restore` is done. */
    used(user: string, place: string, review: string, child: string) { mine(user, place); return sent.has(`${review} ${child}`); },
    any: () => next(async () => { const raw = await store.getItem(FORMS_KEY); if (!raw) return false; try { return Object.values((JSON.parse(raw) as Partial<Kept>).places ?? {}).flatMap(f => Object.values(f ?? {})).some(w => isWritten(w) && (worth(w) || isHeard(w.voice))); } catch { return true; } }),
    wipe: () => { clear(); owner = ''; return next(() => store.removeItem(FORMS_KEY)); },
    settled: () => next(async () => undefined),
  };
}
