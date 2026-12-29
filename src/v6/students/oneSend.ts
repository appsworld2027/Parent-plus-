// The number under which approved words go (P401, 29 Dec 2026). A number belongs to one send. Only a send whose answer is not known is repeated, and before anything else goes to that child the server is asked what became of it.
import { shipped, type Words } from '../../library';
import { FirstMessage, defaultReviewClient, stopFirst, type ReviewClient } from '../../voice/service';
import { nextId, numberIn, type createForms, type Send, type Written } from './formStore';
import { newId } from './newId';
import { numberFor, type First, type Outgoing } from './send';

type Store = Pick<ReturnType<typeof createForms>, 'open' | 'over' | 'wait'>;
/** Throws FirstMessage when an earlier message has gone (that send is then over) or when nobody can say. `anyway`: the coach has read it and sends these words as one of their own. */
export async function oneNumber(store: Store, at: { user: string; place: string; batch: string; now: Written }, m: Omit<Outgoing, 'id'>, { anyway = false, sends = true }: { anyway?: boolean; sends?: boolean }, rc: ReviewClient = defaultReviewClient(), t: Words = shipped): Promise<First> {
  const way = numberIn(at.now), mine = at.now[way], own = mine?.gone ? undefined : mine?.id, child = m.child ?? '', open = store.open(at.user, at.place, at.batch, at.now, child);
  const to = (child ? [child] : m.inClass.filter(k => !k.paused).map(k => k.id)).sort().join(), words = `${child} ${m.text}`;
  /** The form's own number, unless a send has it already: a second window with a copy of this form has the same one. */
  const fresh = own && !open.some(x => x.id === own) ? own : own ? nextId(own, child, way) : newId();
  const told = { batch: at.batch, w: at.now }, over = (x: Send) => store.over(at.user, at.place, x.id), went = (x: Send) => new FirstMessage(t('review.first-went'), 'went', x.id);
  const look = async (x: Send) => { const there = rc.stored ? await rc.stored(x.id).catch(() => undefined) : undefined; if (there === undefined || there?.gone === null) throw new FirstMessage(t('review.first-not-known'), 'unknown', x.id); if (there?.gone) { store.over(at.user, at.place, x.id, told); throw went(x); } return there; };
  if (mine?.gone && !anyway) { store.over(at.user, at.place, mine.id, told); throw new FirstMessage(t('review.first-went'), 'went', mine.id); }
  let same: First | undefined;
  const alike = (x: Send) => x.batch === at.batch && x.words.slice(0, x.words.indexOf(' ')) === child && (x.to ? [...x.to].sort().join() === to : true);
  // Told about another message, the coach goes on: these very words, still open, keep their number, or they could go twice. So does a refused send: its number is still good, and a second window with a copy of this form has it too.
  const again = anyway && open.find(x => x.id === own && (x.refused || x.words === words) && alike(x)); if (again) same = await numberFor(again, m, { fresh, sends }, rc, t);
  if (!anyway) for (const x of open) {
    const cut = x.words.indexOf(' '), was = x.words.slice(0, cut), likewise = alike(x);
    // The form's own message, tried again: the server answers what it already did, and sends nothing twice.
    if (likewise && x.id === own && x.words === words) { same = await numberFor(x, m, { fresh, sends }, rc, t); continue; }
    if (await store.wait(x.id)) { if ((x.id === own && (!mine?.words || mine.words === x.words)) || x.words === words) throw went(x); continue; }
    const there = await look(x);
    // It did not go, and it is for the same family: these words take its place, so no second note stays behind and a first request that is still on its way is refused (QA-DEF-14950).
    if (likewise && !same) { same = await numberFor(x, m, { fresh, sends }, rc, t); if (same.id !== x.id) over(x); continue; }
    // For somebody else: stopped first. An invited coach cannot take a note back; the owner still approves each (QA-DEF-14957).
    if (there && sends) { const stopped = await stopFirst({ academy: m.academy, batch: x.batch, id: x.id, revision: there.revision, text: x.words.slice(cut + 1).trim(), child: !!was, to: x.to ?? (was ? [was] : to.split(',')), ordinary: x.ordinary ?? [] }, rc); await look(x); if (!stopped) throw new FirstMessage(t('review.first-not-known'), 'unknown', x.id); }
    over(x);
  }
  return same ?? { id: fresh, words, to: to.split(','), ordinary: m.ordinary ?? [] };
}
