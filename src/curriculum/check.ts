// Is this course, or this coach-type entry, fit to show? One answer for the shipped packs, the load into the database and what the phone reads back.
// Pure; never throws; returns readable errors (empty = fit).
import { dangersIn, dangersSaid } from './danger';
import { packGuardErrors, textGuardError } from './guards';
import { PACK_MANIFESTS, type AnyPack } from './packs/manifests';
import { BAND_MIN_AGE, gateActivity, packSafetyErrors, SAFETY_RULES, SATISFIES } from './packs/safety';
import { homeTaskErrors } from './packs/words';
import { COACH_TYPE_IDS, JOURNEY_STAGES, PLACE_TYPES, type AgeBand, type CoachTypeEntry, type ItemTags } from './types';

const LAUNCH = new Set(['drawing', 'phonetics', 'gymnastics']);
const isArr = (v: unknown): v is unknown[] => Array.isArray(v);

// Structure and minimum content (04-EXPERTISE-PACKS sections 2 and 3, item 6; QA P137 M4). Never throws on any input.
export function packStructureErrors(pack: AnyPack): string[] {
  const p = pack as unknown as Record<string, unknown>;
  if (!p || typeof p !== 'object') return ['pack is not an object'];
  const errors: string[] = [];
  for (const k of ['sessionTemplates', 'activities', 'roadmaps', 'observationDimensions', 'keywords']) if (!isArr(p[k])) errors.push(`${k} must be a list`);
  for (const k of ['copy', 'theme', 'faqDefaults', 'opportunities', 'welcomeKit', 'review', 'specialisations']) if (!p[k] || typeof p[k] !== 'object') errors.push(`${k} is missing`);
  if (!(typeof p.version === 'number' && p.version >= 1)) errors.push('version must be 1 or more');
  if (errors.length) return errors;
  errors.push(...shapeErrors(pack)); if (errors.length) return errors;
  if (pack.code === 'general') return errors;
  const min = LAUNCH.has(pack.code) ? { t: 6, a: 15 } : { t: 4, a: 8 };
  if (pack.sessionTemplates.length < min.t) errors.push(`needs at least ${min.t} session templates`);
  if (pack.activities.length < min.a) errors.push(`needs at least ${min.a} activities`);
  if (pack.roadmaps.length < 1) errors.push('needs at least 1 roadmap');
  if (pack.observationDimensions.length < 4 || pack.observationDimensions.length > 6) errors.push('needs 4 to 6 observation dimensions');
  // Every roadmap week offers at least one template to each of the roadmap's age bands (QA P137 M2).
  const byId = new Map(pack.sessionTemplates.map(t => [t.id, t]));
  pack.roadmaps.forEach((r, i) => (r.weeks ?? []).forEach((w, j) => {
    for (const band of r.ageBands ?? []) if (!(w.templateIds ?? []).some(id => byId.get(id)?.ageBands?.includes(band))) errors.push(`roadmaps[${i}] (${r.id}) week ${j + 1} has no template for age ${band}`);
  }));
  return errors;
}

// Every part a screen draws or the picker reads has the kind of value they expect: one item without its ages would stop the whole subject for every coach (QA Q280D).
const words = (v: unknown): boolean => typeof v === 'string' && !!v.trim(), wordList = (v: unknown): boolean => isArr(v) && v.every(words);
const known = (list: readonly string[]) => (v: unknown): boolean => isArr(v) && v.length > 0 && v.every(x => list.includes(x as string));
const BANDS = known(['3-5', '6-8', '9-12', '13+']), LEVELS = known(['beginner', 'intermediate', 'advanced']);
function shapeErrors(pack: AnyPack): string[] {
  const errors: string[] = [], need = (at: string, x: unknown, rules: Record<string, (v: unknown) => boolean>, optional: Record<string, (v: unknown) => boolean> = {}) => {
    if (!isObj(x)) { errors.push(`${at} must be an object`); return false; }
    for (const [k, ok] of Object.entries(rules)) if (!ok(x[k])) errors.push(`${at} (${String(x.id ?? '')}) ${k === 'ageBands' ? 'needs a known age band' : `${k} is missing or has the wrong form`}`);
    for (const [k, ok] of Object.entries(optional)) if (x[k] !== undefined && !ok(x[k])) errors.push(`${at} (${String(x.id ?? '')}) ${k} has the wrong form`); return true;
  };
  const id = (v: unknown) => typeof v === 'string' && ID.test(v), bool = (v: unknown) => typeof v === 'boolean';
  pack.sessionTemplates.forEach((t, i) => { const at = `sessionTemplates[${i}]`;
    if (need(at, t, { id, title: words, objective: words, ageBands: BANDS, levels: LEVELS, equipment: wordList, materials: wordList, observe: wordList, stages: isArr }) && isArr(t.stages)) t.stages.forEach((s, j) => need(`${at} (${t.id}) stage ${j}`, s, { kind: known2, title: words, steps: wordList, weight: v => typeof v === 'number' && Number.isFinite(v) })); });
  pack.activities.forEach((a, i) => need(`activities[${i}]`, a, { id, title: words, objective: words, easier: words, harder: words, ageBands: BANDS, equipment: wordList, preparation: wordList, steps: wordList, minutes: Number.isInteger, supervised: bool }, { levels: LEVELS }));
  pack.roadmaps.forEach((r, i) => { const at = `roadmaps[${i}]`; if (need(at, r, { id, title: words, ageBands: BANDS, weeks: isArr }, { levels: LEVELS }) && isArr(r.weeks)) r.weeks.forEach((w, j) => need(`${at} (${r.id}) week ${j + 1}`, w, { theme: words, templateIds: wordList })); });
  return errors;
}
const known2 = (v: unknown): boolean => ['warmup', 'main', 'explore', 'close'].includes(v as string);
/** Everything in a course that is read but not done, one text each. */
function saidIn(pack: AnyPack): [string, string][] {
  const out: [string, string][] = [], walk = (at: string, v: unknown) => { if (typeof v === 'string') { if (!/\.(?:id|dimension)$/.test(at) && !/\.(?:tags|templateIds)\b/.test(at)) out.push([at, v]); } else if (isArr(v)) v.forEach((x, i) => walk(`${at}[${i}]`, x)); else if (isObj(v)) for (const [k, x] of Object.entries(v)) walk(`${at}.${k}`, x); };
  // The title of a parents' question is what the parent asks ("Do they skate without a helmet?"); the answer is ours and is read.
  (pack.parentQuestions ?? []).forEach((q, i) => walk(`parentQuestions[${i}].text`, q.text));
  for (const k of ['tips', 'growthIdeas', 'homeTasks', 'feedbackWords', 'roadmaps', 'copy', 'faqDefaults', 'opportunities', 'welcomeKit'] as const) walk(k, pack[k]);
  return out;
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const PICTURE = /^[a-z]+\/[a-z0-9_-]{1,60}$/;
const LISTS: Record<string, { label: string; ok: (v: unknown) => boolean }> = {
  coachTypes: { label: 'coach type', ok: v => (COACH_TYPE_IDS as readonly unknown[]).includes(v) },
  stages: { label: 'journey stage', ok: v => (JOURNEY_STAGES as readonly unknown[]).includes(v) },
  placeTypes: { label: 'place', ok: v => (PLACE_TYPES as readonly unknown[]).includes(v) },
  courses: { label: 'course', ok: v => typeof v === 'string' && own(PACK_MANIFESTS, v) },
};
function oneTags(at: string, tags: unknown, specialisations: string[] | null): string[] {
  if (tags === undefined) return [];
  if (!isObj(tags)) return [`${at} tags must be an object`];
  return Object.entries(tags).flatMap(([k, v]) => {
    if (v === undefined) return [];
    if (k === 'pictureId') return typeof v === 'string' && PICTURE.test(v) ? [] : [`${at} picture "${String(v)}" is not an id of the picture list`];
    const rule = k === 'specialisations' && specialisations ? { label: 'specialisation of this course', ok: (x: unknown) => specialisations.includes(x as string) } : own(LISTS, k) ? LISTS[k] : null;
    if (!rule) return [`${at} unknown tag "${k}"`];
    if (!isArr(v)) return [`${at} ${k} must be a list`];
    if (!v.length) return [`${at} ${k} is empty: leave it out when the item fits everyone`];
    return v.filter(x => !rule.ok(x)).map(x => `${at} "${String(x)}" is not a known ${rule.label}`);
  });
}
/** The parts of a course that hold items with an id and tags. */
export const ITEM_LISTS = ['sessionTemplates', 'activities', 'roadmaps', 'feedbackWords', 'parentQuestions', 'tips', 'growthIdeas'] as const;
const ID = /^[a-z0-9][a-z0-9-]{1,59}$/;
export function tagErrors(pack: AnyPack): string[] {
  const manifest = own(PACK_MANIFESTS, pack.code) ? PACK_MANIFESTS[pack.code] : null, labels = Object.keys((manifest ?? pack).specialisations ?? {});
  return ITEM_LISTS.flatMap(list => ((pack[list] ?? []) as { id: string; tags?: unknown }[]).flatMap((x, i) => oneTags(`${list}[${i}] (${x?.id})`, x?.tags, labels)));
}
// The optional V6 lists: each a list, each item with an id of its own, no empty line, feedback words only for what the course observes.
function lineErrors(pack: AnyPack): string[] {
  const errors: string[] = [], text = (v: unknown) => typeof v === 'string' && !!v.trim();
  for (const list of ['feedbackWords', 'parentQuestions', 'tips', 'growthIdeas'] as const) {
    const items: unknown = pack[list]; if (items === undefined) continue;
    if (!isArr(items)) { errors.push(`${list} must be a list`); continue; }
    const ids = new Set<unknown>();
    items.forEach((x, i) => {
      const at = `${list}[${i}]`;
      if (!isObj(x)) { errors.push(`${at} must be an object`); return; }
      if (typeof x.id !== 'string' || !ID.test(x.id) || ids.has(x.id)) errors.push(`${at} needs an id of its own`); ids.add(x.id);
      if (list === 'feedbackWords') {
        if (!pack.observationDimensions.includes(x.dimension as string)) errors.push(`${at} "${String(x.dimension)}" is not something this course observes`);
        if (!isArr(x.words) || !x.words.length || !x.words.every(text)) errors.push(`${at} needs words`);
      } else if (!text(x.title) || !text(x.text)) errors.push(`${at} needs a title and a text`);
    });
  }
  return errors;
}
const lessonText = (t: AnyPack['sessionTemplates'][number]) => [t.title, t.objective, ...t.stages.flatMap(s => [s.title, ...s.steps])].join(' \n ');
const activityText = (a: AnyPack['activities'][number]) => [a.title, a.objective, ...a.preparation, ...a.steps, a.easier, a.harder].join(' \n ');
const lists = (e: string[], need: string) => { const has = new Set(e.map(x => x.trim().toLowerCase())); return (SATISFIES[need] ?? [need]).some(x => has.has(x)); };
// Dangers in ordinary words, in every subject (danger.ts). A lesson of a movement subject also names its kit, or "open floor space".
function dangerErrors(pack: AnyPack, quick: boolean): string[] {
  const one = (at: string, x: { ageBands: AgeBand[]; equipment: string[] }, text: string) => {
    const from = x.ageBands.length ? Math.min(...x.ageBands.map(b => BAND_MIN_AGE[b])) : 0;
    return [...(pack.physical && !x.equipment.length ? [`${at} must list equipment (or "open floor space")`] : []), ...dangersIn(text, pack.physical, false, quick).flatMap(d =>
      d.minAge >= 99 ? [`${at} ${d.label}: never offered to children`] : from < d.minAge ? [`${at} ${d.label} needs age ${d.minAge}+`] : d.requires.filter(n => !lists(x.equipment, n)).map(n => `${at} ${d.label} needs ${n} in its equipment`))];
  };
  return [...saidIn(pack).flatMap(([at, t]) => dangersSaid(t, pack.physical, quick).map(d => `${at} ${d.label}: ${d.minAge >= 99 ? 'never offered to children' : `for ${d.minAge} and over: name the adult, or an age of at least ${d.minAge}`}`)),
    ...pack.sessionTemplates.flatMap((t, i) => one(`sessionTemplates[${i}] (${t.id})`, t, lessonText(t))), ...pack.activities.flatMap((a, i) => one(`activities[${i}] (${a.id})`, a, activityText(a)))];
}
/** Kit every class of a subject has (a football class has a ball): it counts as there before the coach says what they have. Never something that needs an adult, protection or a pool beside it. */
const NOT_BASIC = /pool|water|adult|spotter|skate|helmet|guard|pads|trampoline|beam|\bhard\b|leather|goal|bars?\b|rings?\b|vault/i;
const basicErrors = (pack: AnyPack): string[] => pack.basicKit === undefined ? [] : !isArr(pack.basicKit) || !pack.basicKit.every(k => typeof k === 'string' && k.trim()) ? ['basicKit must be a list of equipment words']
  : pack.basicKit.filter(k => NOT_BASIC.test(k)).map(k => `basicKit "${k}" is not something to take for granted`);
// An item made for one specialisation (futsal, trampoline) must also meet that specialisation's own rules.
function specialisationErrors(pack: AnyPack): string[] {
  if (!pack.physical) return [];
  const one = (at: string, x: { ageBands: AgeBand[]; equipment: string[]; tags?: ItemTags }, text: string) => (x.tags?.specialisations ?? []).flatMap(specialisation => {
    const gate = gateActivity(pack.code, text, { specialisation, equipment: x.equipment, youngestAge: x.ageBands.length ? Math.min(...x.ageBands.map(b => BAND_MIN_AGE[b])) : 0 });
    return gate.allowed ? [] : [`${at} ${specialisation}: ${gate.reason}`];
  });
  return [...pack.sessionTemplates.flatMap((t, i) => one(`sessionTemplates[${i}] (${t.id})`, t, lessonText(t))),
    ...pack.activities.flatMap((a, i) => one(`activities[${i}] (${a.id})`, a, activityText(a)))];
}
/** `quick`: for a course that comes with the app, on the phone (danger.ts). */
export function courseErrors(pack: AnyPack, quick = false): string[] {
  try {
    const structure = packStructureErrors(pack); if (structure.length) return structure;
    const lines = lineErrors(pack); if (lines.length) return lines;
    // A movement subject nobody wrote safety rules for would pass every rule: refuse it instead.
    const rules = pack.physical && !own(SAFETY_RULES, `pack:${pack.code}`) ? [`a physical course needs safety rules: no safety rules for ${pack.code} in packs/safety.ts`] : [];
    if (!pack.physical && own(PACK_MANIFESTS, pack.code) && PACK_MANIFESTS[pack.code].physical) rules.push('physical must stay true: this is a movement subject');
    return [...packGuardErrors(pack), ...packSafetyErrors(pack), ...tagErrors(pack), ...homeTaskErrors(pack), ...specialisationErrors(pack), ...dangerErrors(pack, quick), ...basicErrors(pack), ...(pack.held === undefined || words(pack.held) ? [] : ['held needs the reason in words']), ...rules];
  } catch (e) { return [`malformed course: ${String((e as Error)?.message ?? e)}`]; }
}

export function coachTypeErrors(entry: CoachTypeEntry): string[] {
  const e: unknown = entry; if (!isObj(e)) return ['the entry is not an object'];
  const errors: string[] = [], ids = new Set<unknown>();
  if (!(COACH_TYPE_IDS as readonly unknown[]).includes(e.coachType)) errors.push(`"${String(e.coachType)}" is not a known coach type`);
  if (!(Number.isInteger(e.version) && (e.version as number) >= 1)) errors.push('version must be 1 or more');
  if (typeof e.label !== 'string' || !e.label.trim()) errors.push('label is missing');
  for (const list of ['nextActions', 'tips', 'growthIdeas', 'emptyStates']) {
    const items = e[list];
    if (!isArr(items)) { errors.push(`${list} must be a list`); continue; }
    if (list === 'nextActions' && !items.length) errors.push('needs at least one next action');
    items.forEach((x, i) => {
      const at = `${list}[${i}]`; if (!isObj(x)) { errors.push(`${at} must be an object`); return; }
      if (typeof x.id !== 'string' || !ID.test(x.id) || ids.has(x.id)) errors.push(`${at} needs an id of its own`); ids.add(x.id);
      for (const k of ['title', 'text', ...(list === 'emptyStates' ? ['place'] : [])]) {
        const v = x[k]; if (typeof v !== 'string' || !v.trim()) errors.push(`${at} ${k} is empty`);
        else { const bad = textGuardError(v) ?? dangersSaid(v, true)[0]?.label; if (bad) errors.push(`${at} ${k} ${bad}: "${v}"`); }
      }
      if (x.goTo !== undefined && (typeof x.goTo !== 'string' || !/^[a-z_]{2,30}$/.test(x.goTo))) errors.push(`${at} goTo must be a screen id`);
      errors.push(...oneTags(at, x.tags, null));
    });
  }
  return errors;
}
