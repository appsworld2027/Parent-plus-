// Whose names stand in words for an enquiry: a reply, or an invitation to connect. It goes to somebody who is no family of the academy yet, so it names none of its children (V6-R-26, A8, QA-DEF-13781).
// The rule is the one for every message (src/shared/childNames.ts); only what is this person's own differs. Pure.
import { AND, childNamesOf, namesIn, type Names } from '../../shared/childNames';

type Kid = { id?: string; name: string; left?: boolean; archived_at?: string | null };
/** What the parent wrote. */
type Written = { child_name?: string | null; parent_first_name?: string | null; note?: string | null };
const WORD = /[\p{L}\p{M}\p{N}'’-]+/gu;
/** The parent's name and the child's, from the form, are theirs. A name that stands only in the parent's message may be their child or another family's: the coach is asked, never told no and never passed over. */
export function namesForEnquiry(text: string, from: Written, kids: readonly Kid[]): Names {
  const own = [from.parent_first_name, from.child_name].map(s => s?.trim()).filter(Boolean).join(AND) || null, note = from.note?.trim() ?? '';
  const inNote = (k: Kid) => !!note && namesIn(note, childNamesOf([k]), own).certain, others = kids.filter(k => !inNote(k)), found = namesIn(text, childNamesOf(others), own); if (found.certain) return found;
  const theirs = childNamesOf(kids.filter(inNote)); if (!theirs.length) return found;
  const all = namesIn(text, theirs, own), words = all.certain ? [...new Set(text.match(WORD) ?? [])].filter(w => namesIn(w, theirs, own).certain) : all.ask;
  return all.certain && !words.length ? all /* a name written in a way no single word shows */ : { certain: false, ask: [...new Set([...found.ask, ...words])] };
}
