// review-words: the sound of a class review, or of a short video, comes in; the words go out, each part with its second. The sound is in this one request and nowhere else (10-V6.6-CHANGES 6.4, 6.5).
import { LIMITS, type MomentWho, type WordsAnswer } from '../_shared/review/contract.ts';
import { createHandler, isId, need, parse, readForm, seen, type Deps } from '../_shared/review/http.ts';
import { lookAtSound, withoutSilence, withoutTags } from '../_shared/review/sound.ts';
import { twoEars } from './ears.ts';
export const createReviewWords = (deps: Deps) => createHandler('words', deps, async (request, a): Promise<WordsAnswer> => {
  const form = await readForm(request, LIMITS.audioBytes + 65_536), academy = form.get('academy'), audio = form.get('audio'), moment = form.get('moment');
  need(isId(academy) && audio instanceof Blob && audio.size && form.getAll('audio').length === 1); need((audio as Blob).size <= LIMITS.audioBytes, 'TOO_LARGE');
  const visible = moment === null ? [] : seen(parse(moment) as MomentWho), bytes = new Uint8Array(await (audio as Blob).arrayBuffer()), sound = lookAtSound(bytes);
  need(sound && !sound.video, 'NOT_SOUND'); need((sound!.seconds ?? 0) <= LIMITS.audioSeconds, 'TOO_LONG');
  await a.mayUse(academy as string, visible); const loud = withoutSilence(withoutTags(bytes, sound!.kind)); if (loud.silent) { need(false, 'NO_WORDS'); throw new Error(); }
  await a.count(academy as string); const again = async () => { await a.count(academy as string); return true; }, parts = await twoEars(deps.env, a.services, loud.bytes, sound!.kind, a.signal, a.left(), again, deps.fetch, loud.at);
  need(parts.length, 'NO_WORDS'); return { text: parts.map(p => p.text).join(' '), parts };
});
