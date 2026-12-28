// review-sort: the coach's words come in, sorted lines and ideas go out (10-V6.6-CHANGES 4.4, 6.4). On every code the app sorts with its own fixed rules.
import { LIMITS, SERVER_MS, type SortAnswer, type SortRequest } from '../_shared/review/contract.ts';
import { createHandler, isActivity, isChild, isId, isLabel, isList, isText, need, once, parse, Refusal, type Deps } from '../_shared/review/http.ts';
import { sortOrder, think } from '../_shared/review/services.ts';
import { prepareSort } from '../_shared/review/sort.ts';
const MAX_BODY = 262_144;
export const createReviewSort = (deps: Deps) => createHandler('sort', deps, async (request, a): Promise<SortAnswer> => {
  need(Number(request.headers.get('Content-Length') ?? 0) <= MAX_BODY); const body = await request.text(); need(body.length <= MAX_BODY); const r = parse(body) as unknown as SortRequest;
  need(isId(r.academy) && isText(r.words, LIMITS.words, false) && (r.way === 'said' || r.way === 'wrote') && isList(r.children, LIMITS.children, isChild) && once(r.children.map(c => c.id)) && isList(r.others ?? [], LIMITS.others, isLabel(LIMITS.name)) && isList(r.activities, LIMITS.activities, isActivity) && isList(r.skills, LIMITS.skills, isLabel(LIMITS.skill)));
  const long = r.words.length > LIMITS.longWords; if (long) a.within(SERVER_MS.sortLong);
  await a.mayUse(r.academy); const p = prepareSort(await a.hideAll(r)); let raw: unknown = null;
  if (p.question) { await a.count(r.academy); raw = await think(deps.env, sortOrder(a.services, r.words.length), p.question, [], a.signal, a.left(), deps.fetch, long ? 12_000 : undefined); }
  const answer = p.check(raw); if (!answer) throw new Refusal('PROVIDER'); return answer;
});
