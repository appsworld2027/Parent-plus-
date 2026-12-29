// moment-notes: up to three stills of a short video, and its words, come in; a draft of the notes goes out (10-V6.6-CHANGES CHG-35, 6.4, 6.6). No video, no sound, and no child whose parent did not say yes.
import { LIMITS, type MomentAnswer, type MomentRequest } from '../_shared/review/contract.ts';
import { createHandler, isActivity, isChild, isId, isLabel, isList, isText, need, once, parse, readForm, Refusal, seen, type Deps } from '../_shared/review/http.ts';
import { prepareMoment } from '../_shared/review/moment.ts';
import { cleanPicture } from '../_shared/review/picture.ts';
import { think } from '../_shared/review/services.ts';
const isSecond = (v: unknown): v is number => typeof v === 'number' && v >= 0 && v <= 600;
export const createMomentNotes = (deps: Deps) => createHandler('moment', deps, async (request, a): Promise<MomentAnswer> => {
  const form = await readForm(request, (LIMITS.pictures + 1) * LIMITS.pictureBytes), files = form.getAll('picture'), r = parse(form.get('request')) as unknown as MomentRequest;
  need([...form.keys()].every(k => k === 'request' || k === 'picture') && files.length && files.every(f => f instanceof Blob)); const pictures = files as unknown as Blob[]; need(pictures.length <= LIMITS.pictures && pictures.every(p => p.size <= LIMITS.pictureBytes), 'TOO_LARGE');
  need(isId(r.academy) && isList(r.at, LIMITS.pictures, isSecond) && r.at.length === pictures.length && isSecond(r.seconds) && isText(r.said, LIMITS.words) && isText(r.wrote, LIMITS.words) && isText(r.subject, LIMITS.label) && isText(r.theme, LIMITS.label) && (r.activity === null || isActivity(r.activity))
    && isList(r.skills, LIMITS.skills, isLabel(LIMITS.skill)) && isList(r.children, LIMITS.children, isChild) && once(r.children.map(c => c.id)) && isList(r.others ?? [], LIMITS.others, isLabel(LIMITS.name)));
  const visible = seen(r); need(visible.every(id => r.children.some(c => c.id === id)));
  const clean = await Promise.all(pictures.map(async p => cleanPicture(new Uint8Array(await p.arrayBuffer())))); need(clean.every(Boolean), 'NOT_PICTURE');
  await a.mayUse(r.academy, visible); const p = prepareMoment(await a.hideAll(r)); await a.count(r.academy);
  const answer = p.check(await think(deps.env, a.services, p.question, clean as Uint8Array[], a.signal, a.left(), deps.fetch)); if (!answer) throw new Refusal('PROVIDER'); return answer;
});
