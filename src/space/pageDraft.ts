// W2.8 page draft prefill (requirements 8.01, 8.04; MODULE-CONTRACTS module 21 draftFromPersona). Pure; never invents facts.
// Produces draft field values for the V4 page editor (same keys as src/coachpage PageValues). Nothing here is public:
// the coach edits and publishes through the page module (lane L5 wires this in). Fields we do not know stay empty.
import { textGuardError, type AgeBand, type ExpertisePack } from '../curriculum';
import type { Persona } from '../persona';
import { promiseIn } from '../teachingpath/promise';

export type PageDraftValues = { activity: string; about: string; age_group: string; area: string; price_note: string };
export type PageDraft = { values: PageDraftValues; prefilled: (keyof PageDraftValues)[] };
export type PageDraftOptions = { ageBand?: AgeBand; ownWords?: string };

const ABOUT_MAX = 600, ACTIVITY_MAX = 60;
const ages = (a: AgeBand) => a === '13+' ? 'Ages 13 and over' : `Ages ${a.replace('-', ' to ')}`;
// The coach's own words join the draft only when they pass the same text rules as pack copy and are not a promise.
const usable = (t: string) => !!t && !textGuardError(t) && !promiseIn([t]);

export function draftFromPersona(persona: Pick<Persona, 'specialisations'>, pack: ExpertisePack, opts: PageDraftOptions = {}): PageDraft {
  const known = pack.code !== 'general';
  const spec = known ? persona.specialisations.find(s => s in pack.specialisations) : undefined;
  const activity = known ? `${pack.label}${spec ? ` (${spec})` : ''}`.slice(0, ACTIVITY_MAX) : '';
  const own = (opts.ownWords ?? '').replace(/\s+/g, ' ').trim();
  // 8.04: the pack's description of what children learn, then the coach's own words. No experience, rank or result claims.
  const intro = known ? `${pack.label} classes${spec ? ` with a focus on ${spec}` : ''}. ${pack.faqDefaults.learn}` : '';
  let about = [intro, usable(own) ? own : ''].filter(Boolean).join(' ');
  if (about.length > ABOUT_MAX) about = intro.length < ABOUT_MAX ? about.slice(0, ABOUT_MAX - 1).replace(/\s+\S*$/, '') + '…' : intro.slice(0, ABOUT_MAX);
  const values: PageDraftValues = { activity, about, age_group: opts.ageBand ? ages(opts.ageBand) : '', area: '', price_note: '' };
  const prefilled = (['activity', 'about', 'age_group'] as const).filter(k => values[k]);
  return { values, prefilled: [...prefilled] };
}
