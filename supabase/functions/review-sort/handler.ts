// review-sort: the coach's words come in, sorted lines and ideas go out (10-V6.6-CHANGES 4.4, 6.4). On every code the app sorts with its own fixed rules.
import { LIMITS, type SortAnswer, type SortRequest } from '../_shared/review/contract.ts';
import { createHandler, isActivity, isChild, isId, isLabel, isList, isText, need, once, parse, Refusal, type Deps } from '../_shared/review/http.ts';
import { ServiceFault, sortOrder, think } from '../_shared/review/services.ts';
import { prepareSort } from '../_shared/review/sort.ts';
const MAX_BODY = 262_144;
/** Also when a service does not hear that it should stop. */
const inTime = <T>(work: Promise<T>, ms: number): Promise<T> => { let timer: ReturnType<typeof setTimeout>; return Promise.race([work, new Promise<never>((_, no) => { timer = setTimeout(() => no(new ServiceFault('full')), ms); })]).finally(() => clearTimeout(timer)); };
export const createReviewSort = (deps: Deps) => createHandler('sort', deps, async (request, a): Promise<SortAnswer> => {
  need(Number(request.headers.get('Content-Length') ?? 0) <= MAX_BODY); const body = await request.text(); need(body.length <= MAX_BODY); const r = parse(body) as unknown as SortRequest;
  need(isId(r.academy) && isText(r.words, LIMITS.words, false) && (r.way === 'said' || r.way === 'wrote') && isList(r.children, LIMITS.children, isChild) && once(r.children.map(c => c.id)) && isList(r.others ?? [], LIMITS.others, isLabel(LIMITS.name)) && isList(r.activities, LIMITS.activities, isActivity) && isList(r.skills, LIMITS.skills, isLabel(LIMITS.skill)));
  await a.mayUse(r.academy); const p = prepareSort(await a.hideAll(r)); let raws: unknown[] = [];
  // The parts of a long note side by side, one use for all. One that fails or is late is left out: its sentences come back as they were said.
  if (p.question) { await a.count(r.academy); const ms = a.left() - 400, done = await Promise.allSettled(p.questions.map(q => inTime(think(deps.env, sortOrder(a.services, JSON.parse(q.user).words.length), q, [], a.signal, ms, deps.fetch), ms + 200)));
    if (done.every(d => d.status === 'rejected')) throw (done.find(d => !(d.reason instanceof ServiceFault && d.reason.kind === 'full')) ?? done[0]).reason; raws = done.map(d => (d.status === 'fulfilled' ? d.value : null)); }
  const answer = p.check(...raws); if (!answer) throw new Refusal('PROVIDER'); return answer;
});
