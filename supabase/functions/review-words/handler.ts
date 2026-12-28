// review-words: the sound of a class review, or of a short video, comes in; the words go out, each part with its second. The sound is in this one request and nowhere else (10-V6.6-CHANGES 6.4, 6.5).
import { LIMITS, type MomentWho, type WordsAnswer } from '../_shared/review/contract.ts';
import { createHandler, isId, need, parse, readForm, seen, type Deps } from '../_shared/review/http.ts';
import { hear } from '../_shared/review/services.ts';
import { cleanWords, lookAtSound, withoutSilence, withoutTags } from '../_shared/review/sound.ts';
export const createReviewWords = (deps: Deps) => createHandler('words', deps, async (request, a): Promise<WordsAnswer> => {
  const form = await readForm(request, LIMITS.audioBytes + 65_536), academy = form.get('academy'), audio = form.get('audio'), language = form.get('language') ?? undefined, moment = form.get('moment');
  need(isId(academy) && audio instanceof Blob && audio.size && form.getAll('audio').length === 1 && (language === undefined || (typeof language === 'string' && /^[a-z]{2,3}$/.test(language)))); need((audio as Blob).size <= LIMITS.audioBytes, 'TOO_LARGE');
  const visible = moment === null ? [] : seen(parse(moment) as MomentWho), bytes = new Uint8Array(await (audio as Blob).arrayBuffer()), sound = lookAtSound(bytes);
  need(sound && !sound.video, 'NOT_SOUND'); need((sound!.seconds ?? 0) <= LIMITS.audioSeconds, 'TOO_LONG');
  await a.mayUse(academy as string, visible); const loud = withoutSilence(withoutTags(bytes, sound!.kind)); if (loud.silent) { need(false, 'NO_WORDS'); throw new Error(); }
  await a.count(academy as string); const pieces = await hear(deps.env, a.services, loud.bytes, sound!.kind, language as string | undefined, a.signal, a.left(), deps.fetch);
  const words = cleanWords(pieces.map(p => ({ ...p, start: loud.at(p.start) }))); need(words.parts.length, 'NO_WORDS'); return words;
});
