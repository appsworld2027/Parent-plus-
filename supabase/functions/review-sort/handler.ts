// review-sort: the coach's words come in, sorted lines and ideas go out (10-V6.6-CHANGES 4.4, 6.4). On every code the app sorts with its own fixed rules.
import { LIMITS, type SortAnswer, type SortRequest } from '../_shared/review/contract.ts';
import { createHandler, isActivity, isChild, isId, isLabel, isList, isText, need, once, parse, Refusal, type Deps } from '../_shared/review/http.ts';
import { ServiceFault, sortOrder, think } from '../_shared/review/services.ts';
import { prepareSort } from '../_shared/review/sort.ts';
const MAX_BODY = 262_144;
export const createReviewSort = (deps: Deps) => createHandler('sort', deps, async (request, a): Promise<SortAnswer> => {
  need(Number(request.headers.get('Content-Length') ?? 0) <= MAX_BODY); const body = await request.text(); need(body.length <= MAX_BODY); const r = parse(body) as unknown as SortRequest;
  need(isId(r.academy) && isText(r.words, LIMITS.words, false) && (r.way === 'said' || r.way === 'wrote') && isList(r.children, LIMITS.children, isChild) && once(r.children.map(c => c.id)) && isList(r.others ?? [], LIMITS.others, isLabel(LIMITS.name)) && isList(r.activities, LIMITS.activities, isActivity) && isList(r.skills, LIMITS.skills, isLabel(LIMITS.skill)));
  await a.mayUse(r.academy); const p = prepareSort(await a.hideAll(r)); let raws: unknown[] = [];
  if (p.questions.length) {
    await a.count(r.academy); const left = a.left(), faults: unknown[] = []; let timer: ReturnType<typeof setTimeout> | undefined; const over = new Promise<never>((_ok, no) => { timer = setTimeout(() => no(new ServiceFault('full')), left); }); over.catch(() => undefined);
    // The parts of a long note side by side. One that fails or is late is missing: its sentences come back as they were said.
    try { raws = await Promise.all(p.questions.map((q, i) => Promise.race([think(deps.env, sortOrder(a.services, r.words.length, i), q, [], a.signal, left, deps.fetch), over]).catch(e => { faults.push(e); return null; }))); } finally { clearTimeout(timer); }
    if (faults.length === raws.length) throw faults.find(e => !(e instanceof ServiceFault && e.kind === 'full')) ?? faults[0];
  }
  const answer = p.checkAll(raws); if (!answer) throw new Refusal('PROVIDER'); return answer;
});
