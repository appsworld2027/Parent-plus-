// The feedback being written, kept while the coach goes to the preview and back, and on this phone so a reload does not lose it (QA-DEF-13304).
// It holds words about a child: for one coach, each academy apart; removed when it is sent, when another coach signs in and at every sign-out (SO-01). Of Voice the words are kept, never the sound; a voice note of the server (before V6.6) stays there.
// Nothing is sent from here: a message leaves only by the coach's own Approve and send.
import type { StorageDriver } from '../../auth/storage';
import type { PendingDraft } from '../../voice/service';
import { emptyForm, type Form, type Suggested } from './model';
import type { First } from './send';
import { isHarm, isHere, type SpokenDraft } from './onPhone';

export const FORMS_KEY = 'parentplus.feedback-forms.v1';
export type Written = { form: Form; /** What the empty fields showed when Preview was pressed: the message is made of exactly that. */ offered?: Suggested; /** The child the form was opened for, so opening it for another starts afresh. */ openedFor: string; /** The message the owner gave back, which these words replace. */ replaces?: string; /** The class date whose review gave the first words, the child they are about, and those words (fromReview.ts).  */ from?: { review: string; child: string; text: string }; /** What was approved last (numberFor in send.ts). */ sendId?: First; voice?: { draft: PendingDraft; transcript: string; /** Item id to child id, where the coach settled an unclear name. */ settled: Record<string, string> } };
type Forms = Map<string, Written>;
type Kept = { owner: string; /** By academy. */ places: Record<string, Record<string, Written>> };
/** Anything a coach would miss: more than who it is for and how it is written. */
export const worth = ({ form: f }: Written) => !!(f.skills.length || f.conf || f.eff || f.topic !== undefined || f.next !== undefined || f.home !== undefined || f.milestone || f.text);
/** What was heard, split on this phone: nowhere else is it kept (QA-DEF-15048). */
const heard = (w: Written) => (isHere(w.voice?.draft) ? w.voice : undefined);
const isHeard = (v: Written['voice']) => isHere(v?.draft) && typeof v?.transcript === 'string' && !!v.settled && typeof v.settled === 'object' && typeof v.draft.draftId === 'string' && Array.isArray(v.draft.items) && v.draft.items.every(i => typeof i?.id === 'string' && typeof i.text === 'string');
/** Something of the coach's own: written, chosen or heard. */
export const busy = (w: Written) => worth(w) || !!w.voice;
/** Only the words that a review gave, exactly as they came. Once they were approved they carry a message number, which the review cannot give again: without it a second try could reach the parent twice (QA-DEF-15064). */
export const untouched = (w: Written) => !!w.from?.text && !w.sendId && w.form.mode === 'type' && w.form.text === w.from.text && !w.voice && !worth({ ...w, form: { ...w.form, text: '' } });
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
  let owner = '', loaded = false, queue: Promise<unknown> = Promise.resolve(); const places = new Map<string, Forms>(), sent = new Set<string>();
  /** Where the words about one child wait while the class's form is about another; what was put there first comes back first. */
  const besides = (batch: string, who: string) => `${batch}|${who}`;
  /** Words, before the mark that there are none. */
  const waitsFor = (forms: Forms, batch: string, who: string) => { const key = besides(batch, who), all = [...forms.keys()].filter(k => k === key || k.startsWith(`${key}|`)); return all.find(k => busy(forms.get(k)!)) ?? all[0]; };
  /** The coach emptied what a review gave for this child: that is remembered under the child, or the review would give it again (QA-DEF-15066). It is no waiting work. */
  const markCleared = (forms: Forms, batch: string, { from, form }: Written) => { if (from?.text && !form.text && from.child === form.who) forms.set(`${besides(batch, form.who)}|0`, { form: { ...emptyForm(form.who), mode: 'type' }, openedFor: form.who, from }); };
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
  const mine = (user: string, place: string): Forms => { if (user !== owner) { places.clear(); sent.clear(); owner = user; loaded = false; } let forms = places.get(place); if (!forms) places.set(place, forms = new Map()); return forms; };
  /** What the phone kept for this coach, once: also before the first write, or that would write over another academy's words. */
  const load = async () => {
    if (loaded || !owner) return; const user = owner, raw = await store.getItem(FORMS_KEY); if (user !== owner) return; loaded = true; if (!raw) return;
    let kept: Partial<Kept> & { academy?: string; forms?: Record<string, Written> } = {}; try { kept = JSON.parse(raw) as Kept; } catch { /* damaged: removed below */ }
    if (kept?.owner !== user) { await store.removeItem(FORMS_KEY); return; }
    for (const [place, all] of Object.entries(kept.places ?? (kept.academy ? { [kept.academy]: kept.forms ?? {} } : {}))) { const forms = mine(user, place); for (const [batch, w] of Object.entries(all ?? {})) { if (!isWritten(w)) continue; const whole = isHeard(w.voice) ? w : { ...w, voice: undefined }; if (forms.has(batch)) setAside(forms, whole, forms.get(batch)!.voice); else forms.set(batch, whole); } }
  };
  /** Without its voice; a form in which nothing else stands goes. */
  const strip = (forms: Forms, key: string, w: Written, voice?: Voice) => { const { voice: _, ...rest } = w; if (voice || worth(rest) || rest.from) forms.set(key, { ...rest, ...(voice && { voice }) }); else forms.delete(key); };
  /** True when something about harm was old enough to go. */
  const aged = () => { let some = false; for (const forms of places.values()) for (const [key, w] of [...forms]) { const v = heard(w); if (!v || !v.draft.items.some(i => isHarm(i.flag)) || clock() - Date.parse(v.draft.createdAt) < HARM_MS) continue; some = true; strip(forms, key, w, only(v, f => !isHarm(f))); } return some; };
  const write = () => void next(async () => {
    await load(); aged(); const keep = [...places].map(([place, forms]) => [place, Object.fromEntries([...forms].filter(([, w]) => worth(w) || !!w.from || !!heard(w)).map(([batch, w]) => [batch, { ...w, voice: heard(w) }]))] as const).filter(([, forms]) => Object.keys(forms).length);
    if (keep.length) await store.setItem(FORMS_KEY, JSON.stringify({ owner, places: Object.fromEntries(keep) } satisfies Kept)); else await store.removeItem(FORMS_KEY);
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
      const theirs = !!now.from && now.from.child === own && !!now.form.text, key = waitsFor(forms, batch, who), words = !!key && busy(forms.get(key)!); let next: Written = { ...now, form: { ...now.form, who } };
      if (now.from?.child === own && !now.form.text) { markCleared(forms, batch, now); delete next.from; }
      if (theirs || words) { park(forms, batch, now); next = key ? forms.get(key)! : { form: { ...emptyForm(who), mode: 'type' }, openedFor: who }; if (key) forms.delete(key); }
      forms.set(batch, next); write(); return next;
    },
    keep(user: string, place: string, batch: string, w: Written) { const forms = mine(user, place); setAside(forms, forms.get(batch), w.voice); forms.set(batch, w); write(); },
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
    /** The class's form is done with. `went`: the message that was sent, which may be answered long after the coach went on: only that very form goes, wherever it waits, never what was changed in it since nor another child's words. How it is written (`mode`) is no change: a transcript that came during the send turns it to Voice, and waits there without the sent text (QA-DEF-15063). */
    forget(user: string, place: string, batch: string, went?: Written) {
      if (away(user)) return;
      const forms = mine(user, place), from = (went ?? forms.get(batch))?.from; if (from) sent.add(`${from.review} ${from.child}`);
      const words = (w?: Written) => JSON.stringify({ ...w?.form, mode: '' }), same = (w: Written) => w.sendId?.id === went?.sendId?.id && words(w) === words(went), key = went ? [...forms.keys()].find(k => (k === batch || k.startsWith(`${batch}|`)) && same(forms.get(k)!)) : batch;
      const done = key ? forms.get(key) : undefined, came = went && done && heard(done); if (key && done && came && came.draft.draftId !== went.voice?.draft.draftId) forms.set(key, { form: { ...emptyForm(done.form.who), mode: 'voice' }, openedFor: done.form.who, voice: came }); else if (key) { setAside(forms, done); forms.delete(key); } write();
    },
    /** The words of this review were sent, or given to the owner, already: they are not filled in a second time. */
    used(user: string, place: string, review: string, child: string) { mine(user, place); return sent.has(`${review} ${child}`); },
    any: () => next(async () => { const raw = await store.getItem(FORMS_KEY); if (!raw) return false; try { return Object.values((JSON.parse(raw) as Partial<Kept>).places ?? {}).flatMap(f => Object.values(f ?? {})).some(w => isWritten(w) && (worth(w) || isHeard(w.voice))); } catch { return true; } }),
    wipe: () => { places.clear(); sent.clear(); owner = ''; loaded = false; return next(() => store.removeItem(FORMS_KEY)); },
    settled: () => next(async () => undefined),
  };
}
